package com.studentmarketplace.client;

import com.studentmarketplace.category.CategoryRepository;
import com.studentmarketplace.client.ClientDtos.CategoryHit;
import com.studentmarketplace.client.ClientDtos.ListingPage;
import com.studentmarketplace.client.ClientDtos.SearchResult;
import com.studentmarketplace.client.ClientDtos.SellerHit;
import com.studentmarketplace.listing.ListingRepository;
import com.studentmarketplace.listing.ListingSpecifications;
import com.studentmarketplace.listing.ListingStatus;
import com.studentmarketplace.security.AppUserPrincipal;
import com.studentmarketplace.user.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Global search across three data types:
 * listings (title, description, seller name, category name), sellers (name, faculty) and categories (name, slug, description).
 * Every query uses bound parameters and escaped LIKE patterns, so user input never becomes SQL.
 */
@Service
public class ClientSearchService {

    private static final int MAX_SELLERS = 5;
    private static final int MAX_LISTINGS = 8;

    private final ClientListingService listings;
    private final UserRepository users;
    private final CategoryRepository categories;
    private final ListingRepository listingRepository;

    public ClientSearchService(ClientListingService listings, UserRepository users, CategoryRepository categories,
                               ListingRepository listingRepository) {
        this.listings = listings;
        this.users = users;
        this.categories = categories;
        this.listingRepository = listingRepository;
    }

    @Transactional
    public SearchResult search(AppUserPrincipal me, String q, String baseUrl) {
        String query = q == null ? "" : q.trim();
        if (query.isEmpty()) {
            return new SearchResult(query, List.of(), 0, List.of(), List.of());
        }
        String lower = query.toLowerCase(Locale.ROOT);
        String pattern = "%" + ListingSpecifications.escapeLike(lower) + "%";

        ListingPage page = listings.search(me, query, null, null, null, null, "newest", 1, MAX_LISTINGS, baseUrl);

        List<SellerHit> sellers = users.searchSellers(pattern, PageRequest.of(0, MAX_SELLERS)).stream()
                .map(u -> new SellerHit(u.getPublicId(), u.getDisplayName(), u.getFaculty(), u.getAvatarUrl(),
                        listingRepository.countBySellerIdAndStatus(u.getId(), ListingStatus.AVAILABLE)))
                .toList();

        List<CategoryHit> cats = categories.findByActiveTrueOrderByNameAsc().stream()
                .filter(c -> contains(c.getName(), lower) || contains(c.getSlug(), lower)
                        || contains(c.getDescription(), lower))
                .map(c -> new CategoryHit(c.getSlug(), c.getName(), c.getDescription()))
                .toList();

        return new SearchResult(query, page.items(), page.total(), sellers, cats);
    }

    private static boolean contains(String value, String lower) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(lower);
    }
}
