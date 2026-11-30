package com.studentmarketplace.listing;

import com.studentmarketplace.common.Exceptions.BadRequestException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Time-based pricing for listings.
 *
 * <p>The rule is stored in the listing and its step table; the discounted price is a cache in
 * {@code current_price_kzt}. It is recalculated when the listing is written, once per day when the
 * catalog is read and by the daily job, so price filters and sorting stay a simple column compare.
 */
@Service
public class DiscountService {

    public static final int MAX_PERCENT = 90;
    public static final int MAX_STEPS = 4;
    public static final int MIN_DAY = 1;
    public static final int MAX_DAY = 30;

    private final ListingRepository listings;
    private final ListingDiscountStepRepository steps;
    private final Clock clock;

    public DiscountService(ListingRepository listings, ListingDiscountStepRepository steps, Clock clock) {
        this.listings = listings;
        this.steps = steps;
        this.clock = clock;
    }

    /** One step of a progressive discount, decoupled from its entity. */
    public record Step(int dayOffset, int percent) {
    }

    /** The price a buyer sees on {@code today}. */
    public record Price(int basePrice, int finalPrice, int percent, boolean free,
                        LocalDate startsOn, LocalDate nextChangeOn, List<Step> schedule) {

        static Price none(int basePrice) {
            return new Price(basePrice, basePrice, 0, false, null, null, List.of());
        }

        public boolean discounted() {
            return percent > 0;
        }
    }

    public LocalDate today() {
        return LocalDate.now(clock);
    }

    // ---------- reading ----------

    public Price resolve(Listing listing) {
        return resolveStored(listing, steps.findByListingIdOrderByDayOffsetAsc(listing.getId()), today());
    }

    /** Core pricing formula, shared by the API, the lazy refresh and the daily job. */
    public Price resolve(Listing listing, List<Step> schedule, LocalDate today) {
        int base = listing.getPriceKzt();
        DiscountMode mode = listing.getDiscountMode();
        if (mode == null) {
            return Price.none(base);
        }
        LocalDate startsOn = listing.getDiscountStartsOn() == null ? today : listing.getDiscountStartsOn();
        int days = elapsedDays(startsOn, today);

        Integer freeAfter = listing.getDiscountFreeAfterDays();
        boolean free = freeAfter != null && days >= freeAfter;

        int percent = free ? 100 : switch (mode) {
            case FIXED -> listing.getDiscountPercent() == null ? 0 : listing.getDiscountPercent();
            case SCHEDULE -> percentAt(schedule, days);
            case FREE_AFTER -> 0;
        };
        int applied = Math.min(percent, MAX_PERCENT);
        int finalPrice = free ? 0 : (int) Math.round(base * (100 - applied) / 100.0);

        return new Price(base, finalPrice, percent, free, startsOn, nextChange(days, today, schedule, freeAfter),
                schedule);
    }

    private Price resolveStored(Listing listing, List<ListingDiscountStep> stored, LocalDate today) {
        return resolve(listing, toSteps(stored), today);
    }

    public Map<String, List<Step>> stepsByListing(List<String> listingIds) {
        if (listingIds.isEmpty()) {
            return Map.of();
        }
        Map<String, List<Step>> result = new HashMap<>();
        for (ListingDiscountStep step : steps.findByListingIdInOrderByListingIdAscDayOffsetAsc(listingIds)) {
            result.computeIfAbsent(step.getListing().getId(), k -> new ArrayList<>())
                    .add(new Step(step.getDayOffset(), step.getPercent()));
        }
        return result;
    }

    // ---------- writing ----------

    /**
     * Replaces the discount rule of a listing and recalculates its cached price.
     * {@code null} mode removes the discount. An existing start date is kept, so editing a listing
     * does not restart the countdown.
     */
    @Transactional
    public void apply(Listing listing, DiscountMode mode, Integer percent, Integer freeAfterDays,
                      List<Step> newSteps, LocalDate today) {
        validate(mode, percent, freeAfterDays, newSteps);
        if (mode == null) {
            clear(listing, today);
            return;
        }
        LocalDate startsOn = listing.getDiscountMode() != null && listing.getDiscountStartsOn() != null
                ? listing.getDiscountStartsOn()
                : today;
        listing.setDiscount(mode, mode == DiscountMode.FIXED ? percent : null, freeAfterDays, startsOn);

        steps.deleteByListingId(listing.getId());
        steps.flush();
        List<ListingDiscountStep> stored = mode == DiscountMode.SCHEDULE
                ? steps.saveAll(newSteps.stream()
                        .map(s -> new ListingDiscountStep(listing, s.dayOffset(), s.percent()))
                        .toList())
                : List.of();
        recalculate(listing, stored, today);
    }

    @Transactional
    public void clear(Listing listing, LocalDate today) {
        if (listing.getDiscountMode() == null) {
            listing.setComputedPrice(listing.getPriceKzt(), 0, today);
            return;
        }
        listing.clearDiscount();
        steps.deleteByListingId(listing.getId());
        listing.setComputedPrice(listing.getPriceKzt(), 0, today);
    }

    /** Recalculates the cached price of one listing from its stored rule. */
    public void recalculate(Listing listing, LocalDate today) {
        recalculate(listing, steps.findByListingIdOrderByDayOffsetAsc(listing.getId()), today);
    }

    public void recalculate(Listing listing, List<ListingDiscountStep> stored, LocalDate today) {
        Price price = resolveStored(listing, stored, today);
        listing.setComputedPrice(price.finalPrice(), price.free() ? 100 : price.percent(), today);
    }

    /**
     * Brings every listing with a discount up to date for {@code today}. Called before the catalog
     * is read and from the daily job, so a price never lags behind by more than one request.
     */
    @Transactional
    public int refreshDue(LocalDate today) {
        List<Listing> due = listings.findPriceDue(today);
        if (due.isEmpty()) {
            return 0;
        }
        Map<String, List<ListingDiscountStep>> byListing = new HashMap<>();
        for (ListingDiscountStep step : steps.findByListingIdInOrderByListingIdAscDayOffsetAsc(
                due.stream().map(Listing::getId).toList())) {
            byListing.computeIfAbsent(step.getListing().getId(), k -> new ArrayList<>()).add(step);
        }
        for (Listing listing : due) {
            recalculate(listing, byListing.getOrDefault(listing.getId(), List.of()), today);
        }
        return due.size();
    }

    // ---------- validation ----------

    public void validate(DiscountMode mode, Integer percent, Integer freeAfterDays, List<Step> newSteps) {
        List<Step> steps = newSteps == null ? List.of() : newSteps;
        if (mode == null) {
            if (percent != null || freeAfterDays != null || !steps.isEmpty()) {
                throw new BadRequestException("mode NONE must not contain a discount");
            }
            return;
        }
        if (steps.size() > MAX_STEPS) {
            throw new BadRequestException("At most " + MAX_STEPS + " discount steps are allowed");
        }
        if (freeAfterDays != null && (freeAfterDays < MIN_DAY || freeAfterDays > MAX_DAY)) {
            throw new BadRequestException("freeAfterDays must be between " + MIN_DAY + " and " + MAX_DAY);
        }
        switch (mode) {
            case FIXED -> {
                requirePercent(percent);
                if (!steps.isEmpty()) {
                    throw new BadRequestException("A fixed discount has no steps");
                }
            }
            case SCHEDULE -> {
                if (percent != null) {
                    throw new BadRequestException("A progressive discount uses steps, not percent");
                }
                if (steps.isEmpty()) {
                    throw new BadRequestException("Add at least one discount step");
                }
                int previousDay = 0;
                int previousPercent = 0;
                for (Step step : steps) {
                    if (step.dayOffset() < MIN_DAY || step.dayOffset() > MAX_DAY) {
                        throw new BadRequestException("Step days must be between " + MIN_DAY + " and " + MAX_DAY);
                    }
                    if (step.dayOffset() <= previousDay) {
                        throw new BadRequestException("Step days must increase");
                    }
                    if (step.percent() < previousPercent) {
                        throw new BadRequestException("Step percentages must not decrease");
                    }
                    requirePercent(step.percent());
                    previousDay = step.dayOffset();
                    previousPercent = step.percent();
                }
                if (freeAfterDays != null && freeAfterDays <= previousDay) {
                    throw new BadRequestException("The free day must come after the last step");
                }
            }
            case FREE_AFTER -> {
                if (percent != null) {
                    throw new BadRequestException("A free-after discount has no percent");
                }
                if (!steps.isEmpty()) {
                    throw new BadRequestException("A free-after discount has no steps");
                }
                if (freeAfterDays == null) {
                    throw new BadRequestException("freeAfterDays is required");
                }
            }
        }
    }

    private static void requirePercent(Integer percent) {
        if (percent == null || percent < 1 || percent > MAX_PERCENT) {
            throw new BadRequestException("Discount percent must be between 1 and " + MAX_PERCENT);
        }
    }

    // ---------- helpers ----------

    private static int elapsedDays(LocalDate start, LocalDate today) {
        return (int) Math.max(0, ChronoUnit.DAYS.between(start, today));
    }

    private static int percentAt(List<Step> schedule, int days) {
        int percent = 0;
        for (Step step : schedule) {
            if (step.dayOffset() <= days) {
                percent = step.percent();
            }
        }
        return percent;
    }

    private static List<Step> toSteps(List<ListingDiscountStep> stored) {
        return stored.stream().map(s -> new Step(s.getDayOffset(), s.getPercent())).toList();
    }

    private static LocalDate nextChange(int days, LocalDate today, List<Step> schedule, Integer freeAfter) {
        Integer nearest = null;
        for (Step step : schedule) {
            if (step.dayOffset() > days) {
                nearest = nearest == null ? step.dayOffset() : Math.min(nearest, step.dayOffset());
            }
        }
        if (freeAfter != null && freeAfter > days) {
            nearest = nearest == null ? freeAfter : Math.min(nearest, freeAfter);
        }
        return nearest == null ? null : today.plusDays(nearest - days);
    }
}
