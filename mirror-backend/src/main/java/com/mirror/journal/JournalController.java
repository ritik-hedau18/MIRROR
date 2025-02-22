package com.mirror.journal;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/journal")
public class JournalController {

    private final JournalService service;

    public JournalController(JournalService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<EmotionVector> submitJournalEntry(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody Map<String, Object> body) {
        UUID userId = UUID.fromString(jwt.getSubject());
        String text = (String) body.get("text");
        String dateStr = (String) body.get("date");
        
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("Journal text is required");
        }
        
        LocalDate date = dateStr != null ? LocalDate.parse(dateStr) : LocalDate.now();
        EmotionVector vector = service.saveJournalEntry(userId, text, date);
        return ResponseEntity.ok(vector);
    }

    @GetMapping("/history")
    public ResponseEntity<List<EmotionVector>> getEmotionHistory(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok(service.getEmotionVectorsForUser(userId));
    }

    @GetMapping
    public ResponseEntity<JournalEntry> getJournalEntry(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return service.getDecryptedJournalEntry(userId, date)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
// minor tweak: update verification rules and configs
