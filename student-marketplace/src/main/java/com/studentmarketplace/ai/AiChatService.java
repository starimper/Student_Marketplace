package com.studentmarketplace.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class AiChatService {
    private static final Logger log = LoggerFactory.getLogger(AiChatService.class);
    private static final String SYSTEM_PROMPT = "You are the Student Marketplace assistant for a university student marketplace. Help users buy and sell second-hand goods, write clear listing titles and descriptions, choose sensible categories, and explain how to use the platform. Be concise, friendly, and answer in the language used by the user (Russian, Kazakh, or English). Do not claim to have checked live listings, prices, users, payments, or orders. Never request passwords, JWT tokens, bank card data, or other secrets. Do not make purchases, contact sellers, or change marketplace data.";

    private final RestClient client;
    private final ObjectMapper mapper;
    private final String apiKey;
    private final String model;

    public AiChatService(RestClient.Builder builder, ObjectMapper mapper,
                         @Value("${app.ai.api-key:}") String apiKey,
                         @Value("${app.ai.model:openrouter/free}") String model,
                         @Value("${app.ai.base-url:https://openrouter.ai/api/v1}") String baseUrl) {
        // free models can be slow; never let one request hang forever
        SimpleClientHttpRequestFactory timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(Duration.ofSeconds(10));
        timeouts.setReadTimeout(Duration.ofSeconds(90));
        this.client = builder.baseUrl(baseUrl).requestFactory(timeouts).build();
        this.mapper = mapper;
        this.apiKey = apiKey;
        this.model = model;
    }

    public AiChatDtos.ChatResponse reply(String message) {
        return reply(message, List.of());
    }

    public AiChatDtos.ChatResponse reply(String message, List<AiChatDtos.HistoryItem> history) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new AiNotConfiguredException();
        }
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", SYSTEM_PROMPT));
        if (history != null) {
            for (AiChatDtos.HistoryItem item : history) {
                if (item == null || item.content() == null || item.content().isBlank()) continue;
                messages.add(Map.of("role", item.role(), "content", item.content()));
            }
        }
        messages.add(Map.of("role", "user", "content", message));
        // Free models on OpenRouter are often "reasoning" models: they spend tokens thinking
        // before answering, so a small limit (500) left the visible answer empty.
        Map<String, Object> body = Map.of(
                "model", model,
                "messages", messages,
                "temperature", 0.4,
                "max_tokens", 2000
        );
        try {
            String raw = client.post()
                    .uri("/chat/completions")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                    .header("HTTP-Referer", "https://student-marketplace.local")
                    .header("X-Title", "Student Marketplace")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);
            JsonNode root = mapper.readTree(raw);
            String answer = root.path("choices").path(0).path("message").path("content").asText("");
            if (answer.isBlank()) {
                throw new AiProviderException("AI model returned an empty answer. Please try again.");
            }
            return new AiChatDtos.ChatResponse(answer, model);
        } catch (RestClientResponseException ex) {
            int status = ex.getStatusCode().value();
            log.warn("OpenRouter request failed: HTTP {} {}", status, ex.getResponseBodyAsString());
            String hint = switch (status) {
                case 401, 403 -> "check OPENROUTER_API_KEY";
                case 429 -> "free model rate limit reached, wait a minute";
                default -> "provider error";
            };
            throw new AiProviderException("AI provider request failed (HTTP " + status + ": " + hint + ")");
        } catch (Exception ex) {
            if (ex instanceof AiProviderException) throw (AiProviderException) ex;
            log.warn("AI request failed", ex);
            throw new AiProviderException("Could not get an answer from the AI provider. Please try again later.");
        }
    }

    public static class AiNotConfiguredException extends RuntimeException {}
    public static class AiProviderException extends RuntimeException {
        public AiProviderException(String message) { super(message); }
    }
}
