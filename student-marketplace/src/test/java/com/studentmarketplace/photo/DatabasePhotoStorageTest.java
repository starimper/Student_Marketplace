package com.studentmarketplace.photo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** app.storage.mode=db: photos live in the photo_files table (cloud hosts without a persistent disk). */
@SpringBootTest(properties = "app.storage.mode=db")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DatabasePhotoStorageTest {

    private static final String PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper om;
    @Autowired
    JdbcTemplate jdbc;

    @Test
    void photoIsSavedServedAndDeletedFromTheDatabase() throws Exception {
        String token = register();
        Map<String, Object> body = Map.of("title", "Desk lamp in the cloud", "price", 1500, "category", "dorm_home",
                "condition", "good", "images", List.of(PNG));
        MvcResult created = mvc.perform(post("/api/client/listings").contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", "Bearer " + token).content(om.writeValueAsString(body)))
                .andExpect(status().isCreated()).andReturn();
        JsonNode listing = om.readTree(created.getResponse().getContentAsString());
        String id = listing.get("id").asText();
        assertEquals(1, count(id));

        String imagePath = URI.create(listing.get("images").get(0).asText()).getPath();
        mvc.perform(get(imagePath))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        mvc.perform(delete("/api/client/listings/" + id).header("Authorization", "Bearer " + token))
                .andExpect(status().is2xxSuccessful());
        assertEquals(0, count(id));
    }

    private int count(String listingId) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM photo_files WHERE file_path LIKE ?", Integer.class,
                listingId + "/%");
        return n == null ? 0 : n;
    }

    private String register() throws Exception {
        String email = "cloud-" + UUID.randomUUID().toString().substring(0, 8) + "@kbtu.kz";
        MvcResult r = mvc.perform(post("/api/client/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("email", email, "password", "Password123", "name", "Cloud"))))
                .andExpect(status().isCreated()).andReturn();
        return om.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }
}
