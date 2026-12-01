package com.studentmarketplace.admin;

import com.studentmarketplace.common.Exceptions.BadRequestException;
import com.studentmarketplace.common.Exceptions.NotFoundException;
import com.studentmarketplace.common.PageResponse;
import com.studentmarketplace.listing.Listing;
import com.studentmarketplace.listing.ListingRepository;
import com.studentmarketplace.listing.ListingService;
import com.studentmarketplace.listing.ListingSpecifications;
import com.studentmarketplace.listing.ListingStatus;
import com.studentmarketplace.security.AppUserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Set;

/** Moderation of listings by an administrator: see every listing (any status), hide/restore, delete. */
@Service
public class AdminListingService {

    private final ListingRepository listings;
    private final ListingService listingService;

    public AdminListingService(ListingRepository listings, ListingService listingService) {
        this.listings = listings;
        this.listingService = listingService;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminListingRow> list(String q, String status, Pageable pageable) {
        Set<ListingStatus> statuses = status == null || status.isBlank() ? null : Set.of(parse(status));
        Pageable sorted = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by("id")));
        return PageResponse.of(listings.findAll(ListingSpecifications.filter(q, null, null, null, null, statuses), sorted)
                .map(AdminListingRow::from));
    }

    @Transactional
    public AdminListingRow setStatus(String id, String status) {
        Listing listing = listings.findWithRelationsById(id)
                .orElseThrow(() -> new NotFoundException("Listing " + id + " not found"));
        ListingStatus wanted = parse(status);
        if (wanted == ListingStatus.SOLD) {
            throw new BadRequestException("A listing becomes SOLD only through a purchase");
        }
        listing.setStatus(wanted);
        return AdminListingRow.from(listing);
    }

    /** Same rules as the seller's delete (a purchased listing cannot be deleted); the admin may delete any listing. */
    @Transactional
    public void delete(AppUserPrincipal admin, String id) {
        listingService.delete(admin, id);
    }

    private static ListingStatus parse(String status) {
        try {
            return ListingStatus.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Unknown status: " + status);
        }
    }
}
