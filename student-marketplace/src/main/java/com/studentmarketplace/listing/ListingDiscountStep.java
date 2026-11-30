package com.studentmarketplace.listing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** One step of a progressive discount: from {@code dayOffset} days after the start the price is {@code percent}% off. */
@Entity
@Table(name = "listing_discount_steps")
public class ListingDiscountStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "step_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "listing_id", nullable = false)
    private Listing listing;

    @Column(name = "day_offset", nullable = false)
    private int dayOffset;

    @Column(name = "percent", nullable = false)
    private int percent;

    protected ListingDiscountStep() {
    }

    public ListingDiscountStep(Listing listing, int dayOffset, int percent) {
        this.listing = listing;
        this.dayOffset = dayOffset;
        this.percent = percent;
    }

    public Long getId() {
        return id;
    }

    public Listing getListing() {
        return listing;
    }

    public int getDayOffset() {
        return dayOffset;
    }

    public int getPercent() {
        return percent;
    }
}
