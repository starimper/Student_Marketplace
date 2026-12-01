package com.studentmarketplace.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** JSON shapes of API_CONTRACT.md (the React frontend). Field names are exactly the ones the frontend uses. */
public final class ClientDtos {

    private ClientDtos() {
    }

    public record SellerDto(String id, String name, String avatarUrl, String faculty) {
    }

    /**
     * status: "active" (AVAILABLE), "sold", and two extra values the contract does not have:
     * "reserved" and "hidden" (hidden = the seller did not confirm the listing for 37 days).
     * <p>
     * price is the original asking price; finalPrice is what a buyer pays today after the
     * time-based discount, and discountSchedule lists the future steps of a progressive discount.
     */
    public record ListingDto(String id, String title, String description, int price, int finalPrice,
                             int originalPrice, int discountPercent, boolean free,
                             LocalDate discountStartsOn, LocalDate nextDiscountOn,
                             List<DiscountStepDto> discountSchedule, DiscountDto discount,
                             String category, String condition, List<String> images, String status,
                             String sellerId, SellerDto seller, String contact, LocalDate createdAt) {
    }

    /** The stored discount rule, so the edit form can show what the seller chose. */
    public record DiscountDto(String mode, Integer percent, List<DiscountStepDto> steps,
                              Integer freeAfterDays, LocalDate startsOn) {
    }

    /** One step of a progressive discount: in dayOffset days the discount becomes percent%. */
    public record DiscountStepDto(Integer dayOffset, Integer percent) {
    }

    /**
     * Time-based discount sent by the seller. mode is FIXED, SCHEDULE, FREE_AFTER or NONE.
     * A missing discount on PUT keeps the existing one; "NONE" removes it.
     */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record DiscountRequest(String mode, Integer percent, List<DiscountStepDto> steps,
                                  Integer freeAfterDays) {
    }

    /** Page numbers start at 1 (as in the contract). */
    public record ListingPage(List<ListingDto> items, long total, int page, int pageSize) {
    }

    /**
     * Body of POST and PUT /listings. sellerId and seller from the contract are ignored on purpose:
     * the seller is always the logged-in user. images: data URLs (data:image/png;base64,...) for new
     * pictures and the URLs the API returned earlier for pictures to keep, in the wanted order.
     */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ListingRequest(
            @NotBlank @Size(min = 3, max = 120) String title,
            @Size(max = 2000) String description,
            @NotNull @Min(value = 1, message = "must be greater than 0") @Max(100_000_000) Integer price,
            @NotBlank String category,
            @NotBlank String condition,
            @Size(max = 5, message = "at most 5 images") List<String> images,
            @Size(max = 100) String contact,
            DiscountRequest discount) {
    }

    public record StatusRequest(@NotBlank String status) {
    }

    /** role: "student" or "admin"; the frontend uses it only to show or hide the admin panel link. */
    public record UserDto(String id, String name, String email, String avatarUrl, String faculty, Integer year,
                          String telegram, boolean emailVerified, String role) {
    }

    // ---- Global search: listings, sellers and categories in one request ----

    public record SellerHit(String id, String name, String faculty, String avatarUrl, long activeListings) {
    }

    public record CategoryHit(String slug, String name, String description) {
    }

    public record SearchResult(String q, List<ListingDto> listings, long listingsTotal,
                               List<SellerHit> sellers, List<CategoryHit> categories) {
    }

    /** Fields that are missing stay unchanged. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record UserPatch(
            @Size(min = 1, max = 100) String name,
            @Size(max = 100) String faculty,
            @Min(1) @Max(8) Integer year,
            @Size(max = 64) String telegram) {
    }

    public record FavoriteState(@JsonProperty("isFavorite") boolean isFavorite) {
    }

    public record Success(boolean success) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RegisterRequest(
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Size(min = 8, max = 72, message = "must be 8 to 72 characters") String password,
            @NotBlank @Size(max = 100) String name) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record LoginRequest(@NotBlank String email, @NotBlank String password) {
    }

    public record AuthResponse(String token, String tokenType, long expiresInSeconds, UserDto user) {
    }

    // ---- Reviews ----------------------------------------------------------

    public record ReviewDto(String id, String sellerId, String reviewerId, String listingId,
                            String listingTitle, String reviewerName, String reviewerAvatarUrl,
                            int rating, List<String> tags, String comment,
                            Instant createdAt, Instant updatedAt) {
    }

    /** Page numbers start at 1 (as in the listing search of the contract). */
    public record ReviewPage(List<ReviewDto> items, long total, int page, int pageSize) {
    }

    /**
     * Body of POST /reviews. reviewerId and sellerId from the contract are ignored on purpose:
     * the reviewer is the logged-in user and the seller is the owner of the listing.
     */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ReviewRequest(
            @NotBlank String listingId,
            @NotNull @Min(1) @Max(5) Integer rating,
            @Size(max = 9) List<@NotBlank String> tags,
            @Size(max = 2000) String comment) {
    }

    /** Fields that are missing stay unchanged. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ReviewPatch(
            @Min(1) @Max(5) Integer rating,
            @Size(max = 9) List<@NotBlank String> tags,
            @Size(max = 2000) String comment) {
    }

    public record SellerStatsDto(long reviewCount, double averageRating, Map<Integer, Long> distribution,
                                 List<String> topTags, List<String> badges) {
    }

    public record SellerProfileDto(UserDto user, SellerStatsDto stats, long activeListingsCount, long soldCount) {
    }
}
