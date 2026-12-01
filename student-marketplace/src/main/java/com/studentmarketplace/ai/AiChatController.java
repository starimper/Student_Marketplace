package com.studentmarketplace.ai;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiChatController {
    private final AiChatService ai;
    public AiChatController(AiChatService ai) { this.ai = ai; }

    @PostMapping("/chat")
    public AiChatDtos.ChatResponse chat(@Valid @RequestBody AiChatDtos.ChatRequest request) {
        return ai.reply(request.message().trim(), request.history());
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(AiChatService.AiNotConfiguredException.class)
    @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
    public java.util.Map<String, String> notConfigured() {
        return java.util.Map.of("message", "AI assistant is not configured. Add OPENROUTER_API_KEY to the backend environment.");
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(AiChatService.AiProviderException.class)
    @ResponseStatus(HttpStatus.BAD_GATEWAY)
    public java.util.Map<String, String> providerError(AiChatService.AiProviderException ex) {
        return java.util.Map.of("message", ex.getMessage());
    }
}
