package com.studentmarketplace.listing;

/** How the price of a listing changes over time. No discount is represented by {@code null}. */
public enum DiscountMode {
    /** One percentage off, active immediately. */
    FIXED,
    /** A percentage off that grows at configured day offsets after the start date. */
    SCHEDULE,
    /** The whole price drops to zero after the configured number of days. */
    FREE_AFTER
}
