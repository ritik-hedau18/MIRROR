package com.mirror.journal;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class EmotionExtractionService {

    private final ChatClient ollamaChatClient;
    private final ChatClient groqChatClient;
    private final BeanOutputConverter<EmotionVectorConverterDto> converter;

    public EmotionExtractionService(
            @Qualifier("ollamaChatClient") ChatClient ollamaChatClient,
            @Qualifier("groqChatClient") ChatClient groqChatClient) {
        this.ollamaChatClient = ollamaChatClient;
        this.groqChatClient = groqChatClient;
        this.converter = new BeanOutputConverter<>(EmotionVectorConverterDto.class);
    }

    // Helper DTO class for Spring AI BeanOutputConverter to avoid saving database-specific fields
    public static class EmotionVectorConverterDto {
        public double energy;
        public double anxiety;
        public double focus;
        public double socialEngagement;
        public double optimism;
    }

    public EmotionVector extractEmotionVector(String journalText, Map<String, Object> userSettings) {
        // Choose AI provider based on user settings, default to GROQ since Ollama is offline in dev
        boolean useOllama = userSettings != null && "ollama".equalsIgnoreCase((String) userSettings.get("aiProvider"));
        ChatClient chatClient = useOllama ? ollamaChatClient : groqChatClient;

        String formatInstructions = converter.getFormat();
        String systemPrompt = "You are an emotion extraction engine. Given a journal entry, return ONLY a JSON object with exactly these fields:\n" +
                "energy (0.0-1.0), anxiety (0.0-1.0), focus (0.0-1.0), socialEngagement (0.0-1.0), optimism (0.0-1.0).\n" +
                "0.0 = completely absent, 1.0 = extremely high. Return no other text, no explanation, no markdown.\n" +
                "Format instructions:\n" + formatInstructions;

        EmotionVectorConverterDto dto = null;
        int retries = 0;
        while (retries <= 2) {
            try {
                String response = chatClient.prompt()
                        .system(systemPrompt)
                        .user(journalText)
                        .call()
                        .content();
                dto = converter.convert(response);
                if (dto != null) {
                    break;
                }
            } catch (Exception e) {
                System.err.println("Emotion extraction attempt " + (retries + 1) + " failed: " + e.getMessage());
                retries++;
            }
        }

        if (dto == null) {
            // Fallback default values on complete failure
            dto = new EmotionVectorConverterDto();
            dto.energy = 0.5;
            dto.anxiety = 0.5;
            dto.focus = 0.5;
            dto.socialEngagement = 0.5;
            dto.optimism = 0.5;
        }

        return EmotionVector.builder()
                .energy(dto.energy)
                .anxiety(dto.anxiety)
                .focus(dto.focus)
                .socialEngagement(dto.socialEngagement)
                .optimism(dto.optimism)
                .build();
    }
}