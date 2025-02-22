package com.mirror.journal;

import com.mirror.user.User;
import com.mirror.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Cipher;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class JournalService {

    private final JournalRepository journalRepository;
    private final EmotionVectorRepository emotionVectorRepository;
    private final EmotionExtractionService emotionExtractionService;
    private final UserRepository userRepository;

    @Value("${app.aes.encryption-key:temp-encryption-key-32-chars-xyz}")
    private String encryptionKey;

    public JournalService(JournalRepository journalRepository,
                          EmotionVectorRepository emotionVectorRepository,
                          EmotionExtractionService emotionExtractionService,
                          UserRepository userRepository) {
        this.journalRepository = journalRepository;
        this.emotionVectorRepository = emotionVectorRepository;
        this.emotionExtractionService = emotionExtractionService;
        this.userRepository = userRepository;
    }

    private String encrypt(String value) {
        try {
            SecretKeySpec secretKey = new SecretKeySpec(encryptionKey.getBytes(StandardCharsets.UTF_8), "AES");
            Cipher cipher = Cipher.getInstance("AES");
            cipher.init(Cipher.ENCRYPT_MODE, secretKey);
            byte[] encrypted = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(encrypted);
        } catch (Exception e) {
            throw new RuntimeException("Failed to encrypt journal text", e);
        }
    }

    private String decrypt(String encryptedValue) {
        try {
            SecretKeySpec secretKey = new SecretKeySpec(encryptionKey.getBytes(StandardCharsets.UTF_8), "AES");
            Cipher cipher = Cipher.getInstance("AES");
            cipher.init(Cipher.DECRYPT_MODE, secretKey);
            byte[] decrypted = cipher.doFinal(Base64.getDecoder().decode(encryptedValue));
            return new String(decrypted, StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new RuntimeException("Failed to decrypt journal text", e);
        }
    }

    @Transactional
    public EmotionVector saveJournalEntry(UUID userId, String text, LocalDate date) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // 1. Encrypt text
        String encryptedText = encrypt(text);

        // 2. Save or update JournalEntry
        Optional<JournalEntry> existingEntryOpt = journalRepository.findByUserIdAndJournalDate(userId, date);
        JournalEntry journalEntry;
        if (existingEntryOpt.isPresent()) {
            journalEntry = existingEntryOpt.get();
            journalEntry.setEncryptedText(encryptedText);
        } else {
            journalEntry = JournalEntry.builder()
                    .userId(userId)
                    .journalDate(date)
                    .encryptedText(encryptedText)
                    .build();
        }
        journalEntry = journalRepository.save(journalEntry);

        // 3. Extract emotion vector from raw text
        EmotionVector newVector = emotionExtractionService.extractEmotionVector(text, user.getSettingsJson());

        // 4. Save or update EmotionVector
        Optional<EmotionVector> existingVectorOpt = emotionVectorRepository.findByUserIdAndJournalDate(userId, date);
        EmotionVector emotionVector;
        if (existingVectorOpt.isPresent()) {
            emotionVector = existingVectorOpt.get();
            emotionVector.setEnergy(newVector.getEnergy());
            emotionVector.setAnxiety(newVector.getAnxiety());
            emotionVector.setFocus(newVector.getFocus());
            emotionVector.setSocialEngagement(newVector.getSocialEngagement());
            emotionVector.setOptimism(newVector.getOptimism());
        } else {
            emotionVector = EmotionVector.builder()
                    .userId(userId)
                    .journalEntryId(journalEntry.getId())
                    .journalDate(date)
                    .energy(newVector.getEnergy())
                    .anxiety(newVector.getAnxiety())
                    .focus(newVector.getFocus())
                    .socialEngagement(newVector.getSocialEngagement())
                    .optimism(newVector.getOptimism())
                    .build();
        }
        return emotionVectorRepository.save(emotionVector);
    }

    public List<EmotionVector> getEmotionVectorsForUser(UUID userId) {
        return emotionVectorRepository.findByUserIdOrderByJournalDateAsc(userId);
    }

    public Optional<JournalEntry> getDecryptedJournalEntry(UUID userId, LocalDate date) {
        return journalRepository.findByUserIdAndJournalDate(userId, date)
                .map(entry -> {
                    if (entry.getEncryptedText() != null) {
                        try {
                            entry.setEncryptedText(decrypt(entry.getEncryptedText()));
                        } catch (Exception e) {
                            System.err.println("Decryption failed for journal entry " + entry.getId() + ": " + e.getMessage());
                        }
                    }
                    return entry;
                });
    }
}