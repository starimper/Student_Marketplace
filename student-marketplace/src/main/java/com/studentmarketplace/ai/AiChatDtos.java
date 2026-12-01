package com.studentmarketplace.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class AiChatDtos {
    private AiChatDtos() {}

    /** One previous turn of the conversation, so the assistant remembers context. */
    public record HistoryItem(@Pattern(regexp = "user|assistant") String role,
                              @Size(max = 4000) String content) {}

    public record ChatRequest(@NotBlank @Size(max = 2000) String message,
                              @Valid @Size(max = 20) List<HistoryItem> history) {}

    public record ChatResponse(String reply, String model) {}
}
