package com.studentmarketplace.listing;

import com.studentmarketplace.category.Category;
import com.studentmarketplace.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.LocalDate;

/** Table LISTINGS: the core table. The ID (L-101, L-102, ...) is assigned by the system, never by the user. */
@Entity
@Table(name = "listings")
public class Listing {

    @Id
    @Column(name = "listing_id", length = 16)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seller_id", nullable = false)
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(name = "title", nullable = false, length = 120)
    private String title;

    @Column(name = "description", length = 2000)
    private String description;

    @Column(name = "price_kzt", nullable = false)
    private int priceKzt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ListingStatus status;

    @Column(name = "created_at", nullable = false)
    private LocalDate createdAt;

    @Column(name = "last_updated", nullable = false)
    private LocalDate lastUpdated;

    @Column(name = "reminder_sent_on")
    private LocalDate reminderSentOn;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_condition", nullable = false, length = 20)
    private ListingCondition condition = ListingCondition.GOOD;

    /** How a buyer reaches the seller (for example a Telegram name). Shown only to logged-in users. */
    @Column(name = "contact", length = 100)
    private String contact;

    /** Optimistic lock: two simultaneous edits cannot silently overwrite each other. */
    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    // ---- time-based discount (the rule; currentPriceKzt is a cache) ----------------------------

    /** Price the buyer pays today. Kept in a column so price filters and sorting stay simple. */
    @Column(name = "current_price_kzt", nullable = false)
    private int currentPriceKzt;

    /** Percentage shown in the UI; 100 means the listing is free right now. */
    @Column(name = "current_discount_percent", nullable = false)
    private int currentDiscountPercent;

    @Column(name = "price_computed_on")
    private LocalDate priceComputedOn;

    @Enumerated(EnumType.STRING)
    @Column(name = "discount_mode", length = 16)
    private DiscountMode discountMode;

    @Column(name = "discount_percent")
    private Integer discountPercent;

    @Column(name = "discount_free_after_days")
    private Integer discountFreeAfterDays;

    @Column(name = "discount_starts_on")
    private LocalDate discountStartsOn;

    protected Listing() {
    }

    public Listing(String id, User seller, Category category, String title, String description,
                   int priceKzt, LocalDate today) {
        this.id = id;
        this.seller = seller;
        this.category = category;
        this.title = title;
        this.description = description;
        this.priceKzt = priceKzt;
        this.status = ListingStatus.AVAILABLE;
        this.createdAt = today;
        this.lastUpdated = today;
        this.currentPriceKzt = priceKzt;
        this.currentDiscountPercent = 0;
        this.priceComputedOn = today;
    }

    /** A seller edit also confirms that the item is still for sale. */
    public void update(String title, String description, int priceKzt, Category category, LocalDate today) {
        this.title = title;
        this.description = description;
        this.priceKzt = priceKzt;
        this.category = category;
        // Until DiscountService recalculates, the catalog must not show a price for an old base.
        this.currentPriceKzt = priceKzt;
        this.currentDiscountPercent = 0;
        this.priceComputedOn = today;
        confirm(today);
    }

    /** The seller says "still for sale": resets the 30-day clock and brings a hidden listing back. */
    public void confirm(LocalDate today) {
        this.lastUpdated = today;
        this.reminderSentOn = null;
        if (status == ListingStatus.HIDDEN) {
            status = ListingStatus.AVAILABLE;
        }
    }

    public void markReminded(LocalDate today) {
        this.reminderSentOn = today;
    }

    public void updateExtras(ListingCondition condition, String contact) {
        this.condition = condition;
        this.contact = contact;
    }

    public ListingCondition getCondition() {
        return condition;
    }

    public String getContact() {
        return contact;
    }

    public String getId() {
        return id;
    }

    public User getSeller() {
        return seller;
    }

    public Category getCategory() {
        return category;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public int getPriceKzt() {
        return priceKzt;
    }

    public ListingStatus getStatus() {
        return status;
    }

    public void setStatus(ListingStatus status) {
        this.status = status;
    }

    public LocalDate getCreatedAt() {
        return createdAt;
    }

    public LocalDate getLastUpdated() {
        return lastUpdated;
    }

    public LocalDate getReminderSentOn() {
        return reminderSentOn;
    }

    // ---- discount ------------------------------------------------------------------------

    public void setDiscount(DiscountMode mode, Integer percent, Integer freeAfterDays, LocalDate startsOn) {
        this.discountMode = mode;
        this.discountPercent = percent;
        this.discountFreeAfterDays = freeAfterDays;
        this.discountStartsOn = startsOn;
    }

    public void clearDiscount() {
        this.discountMode = null;
        this.discountPercent = null;
        this.discountFreeAfterDays = null;
        this.discountStartsOn = null;
    }

    /** Stores the price that DiscountService calculated for a given day. */
    public void setComputedPrice(int currentPriceKzt, int currentDiscountPercent, LocalDate computedOn) {
        this.currentPriceKzt = currentPriceKzt;
        this.currentDiscountPercent = currentDiscountPercent;
        this.priceComputedOn = computedOn;
    }

    public int getCurrentPriceKzt() {
        return currentPriceKzt;
    }

    public int getCurrentDiscountPercent() {
        return currentDiscountPercent;
    }

    public LocalDate getPriceComputedOn() {
        return priceComputedOn;
    }

    public DiscountMode getDiscountMode() {
        return discountMode;
    }

    public Integer getDiscountPercent() {
        return discountPercent;
    }

    public Integer getDiscountFreeAfterDays() {
        return discountFreeAfterDays;
    }

    public LocalDate getDiscountStartsOn() {
        return discountStartsOn;
    }
}
