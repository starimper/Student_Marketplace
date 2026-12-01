package com.studentmarketplace.client;

import com.studentmarketplace.client.ClientDtos.SearchResult;
import com.studentmarketplace.security.AppUserPrincipal;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** One search box, three kinds of results: listings, sellers and categories. */
@RestController
@RequestMapping("/api/client/search")
@Tag(name = "Frontend contract: global search")
public class ClientSearchController {

    private final ClientSearchService search;

    public ClientSearchController(ClientSearchService search) {
        this.search = search;
    }

    @GetMapping
    public SearchResult search(@AuthenticationPrincipal AppUserPrincipal me, @RequestParam String q) {
        return search.search(me, q, ClientListingController.baseUrl());
    }
}
