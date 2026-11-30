package com.studentmarketplace.listing;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ListingDiscountStepRepository extends JpaRepository<ListingDiscountStep, Long> {

    List<ListingDiscountStep> findByListingIdOrderByDayOffsetAsc(String listingId);

    List<ListingDiscountStep> findByListingIdInOrderByListingIdAscDayOffsetAsc(Collection<String> listingIds);

    void deleteByListingId(String listingId);
}
