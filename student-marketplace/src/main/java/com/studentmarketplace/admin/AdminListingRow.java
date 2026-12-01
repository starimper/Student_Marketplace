package com.studentmarketplace.admin;

import com.studentmarketplace.listing.Listing;

import java.time.LocalDate;

/** One row of the moderation table in the admin panel. */
public record AdminListingRow(String id, String title, String sellerId, String sellerName, String category, String categorySlug,
                              int priceKzt, String status, LocalDate createdAt) {

    public static AdminListingRow from(Listing l) {
        return new AdminListingRow(l.getId(), l.getTitle(), l.getSeller().getPublicId(),
                l.getSeller().getDisplayName(), l.getCategory().getName(), l.getCategory().getSlug(), l.getCurrentPriceKzt(),
                l.getStatus().name(), l.getCreatedAt());
    }
}
