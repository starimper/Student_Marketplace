package com.studentmarketplace;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Admin panel API (roles + CRUD) and the global search across listings, sellers and categories. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminAndSearchTest {

    private static final MediaType JSON = MediaType.APPLICATION_JSON;

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper om;

    @Test
    void meReturnsRole() throws Exception {
        String student = register("Role Check");
        mvc.perform(get("/api/client/auth/me").header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("student"));
        mvc.perform(get("/api/client/auth/me").header("Authorization", bearer(admin())))
                .andExpect(jsonPath("$.role").value("admin"));
    }

    @Test
    void studentIsForbiddenFromAdminApi() throws Exception {
        String student = register("Not Admin");
        mvc.perform(get("/api/admin/users").header("Authorization", bearer(student)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminCategoryCrud() throws Exception {
        String admin = admin();
        String name = "Music " + UUID.randomUUID().toString().substring(0, 6);
        MvcResult created = mvc.perform(post("/api/admin/categories").header("Authorization", bearer(admin))
                        .contentType(JSON).content(om.writeValueAsString(Map.of("name", name, "description", "Guitars"))))
                .andExpect(status().isCreated()).andReturn();
        long id = om.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(put("/api/admin/categories/" + id).header("Authorization", bearer(admin))
                        .contentType(JSON).content(om.writeValueAsString(Map.of("name", name + " X", "description", "Pianos"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.description").value("Pianos"));

        mvc.perform(delete("/api/admin/categories/" + id).header("Authorization", bearer(admin)))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/admin/categories/" + id).header("Authorization", bearer(admin)))
                .andExpect(status().isNotFound());
    }

    @Test
    void categoryWithListingsCannotBeDeleted() throws Exception {
        String seller = register("Cat Seller");
        createListing(seller, "Football boots size 42", "sports");
        long sportsId = categoryId("sports");
        mvc.perform(delete("/api/admin/categories/" + sportsId).header("Authorization", bearer(admin())))
                .andExpect(status().isConflict());
    }

    @Test
    void adminModeratesListingsAndUsers() throws Exception {
        String admin = admin();
        String seller = register("Moderated Seller");
        String id = createListing(seller, "Suspicious item " + UUID.randomUUID(), "other");

        mvc.perform(get("/api/admin/listings").param("q", "Suspicious").header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].sellerName").value("Moderated Seller"));

        mvc.perform(patch("/api/admin/listings/" + id + "/status").param("status", "HIDDEN")
                        .header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("HIDDEN"));

        mvc.perform(delete("/api/admin/listings/" + id).header("Authorization", bearer(admin)))
                .andExpect(status().isNoContent());

        String sellerId = me(seller).get("id").asText();
        mvc.perform(patch("/api/admin/users/" + sellerId + "/role").header("Authorization", bearer(admin))
                        .contentType(JSON).content("{\"role\":\"ADMIN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
        mvc.perform(patch("/api/admin/users/" + sellerId + "/active").header("Authorization", bearer(admin))
                        .contentType(JSON).content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));
    }

    @Test
    void globalSearchFindsListingsSellersAndCategories() throws Exception {
        String unique = "Zhanibek" + UUID.randomUUID().toString().substring(0, 5);
        String seller = registerNamed(unique + " Seller");
        createListing(seller, "Scientific calculator Casio", "electronics");

        // seller name -> seller hit, and the seller's listings
        mvc.perform(get("/api/client/search").param("q", unique))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sellers[0].name").value(unique + " Seller"))
                .andExpect(jsonPath("$.sellers[0].activeListings").value(1))
                .andExpect(jsonPath("$.listings[0].title").value("Scientific calculator Casio"));

        // category name -> category hit
        mvc.perform(get("/api/client/search").param("q", "electr"))
                .andExpect(jsonPath("$.categories[0].slug").value("electronics"));

        // LIKE wildcards in the query are treated as text
        mvc.perform(get("/api/client/search").param("q", "%"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sellers.length()").value(0));
    }

    // ---------- helpers ----------

    private String createListing(String token, String title, String category) throws Exception {
        Map<String, Object> body = Map.of("title", title, "description", "test", "price", 3000,
                "category", category, "condition", "good", "images", List.of());
        MvcResult r = mvc.perform(post("/api/client/listings").contentType(JSON)
                        .header("Authorization", bearer(token)).content(om.writeValueAsString(body)))
                .andExpect(status().isCreated()).andReturn();
        return om.readTree(r.getResponse().getContentAsString()).get("id").asText();
    }

    private long categoryId(String slug) throws Exception {
        MvcResult r = mvc.perform(get("/api/categories")).andReturn();
        for (JsonNode c : om.readTree(r.getResponse().getContentAsString())) {
            if (slug.equals(c.get("slug").asText())) {
                return c.get("id").asLong();
            }
        }
        throw new AssertionError("no category " + slug);
    }

    private JsonNode me(String token) throws Exception {
        MvcResult r = mvc.perform(get("/api/client/auth/me").header("Authorization", bearer(token))).andReturn();
        return om.readTree(r.getResponse().getContentAsString());
    }

    private String register(String name) throws Exception {
        return registerNamed(name);
    }

    private String registerNamed(String name) throws Exception {
        String email = "t-" + UUID.randomUUID().toString().substring(0, 8) + "@kbtu.kz";
        MvcResult r = mvc.perform(post("/api/client/auth/register").contentType(JSON)
                        .content(om.writeValueAsString(Map.of("email", email, "password", "Password123", "name", name))))
                .andExpect(status().isCreated()).andReturn();
        return om.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    private String admin() throws Exception {
        MvcResult r = mvc.perform(post("/api/client/auth/login").contentType(JSON)
                        .content(om.writeValueAsString(Map.of("email", "admin@kbtu.kz", "password", "Admin12345!"))))
                .andExpect(status().isOk()).andReturn();
        return om.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
