package com.mirror.insight;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/insights")
public class InsightCardController {

    private final InsightCardService service;

    public InsightCardController(InsightCardService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<InsightCard>> getActiveInsights(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok(service.getActiveInsights(userId));
    }

    @GetMapping("/history")
    public ResponseEntity<List<InsightCard>> getInsightHistory(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok(service.getInsightHistory(userId));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable UUID id) {
        service.markAsRead(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/evaluate")
    public ResponseEntity<Void> triggerManualEvaluation(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        service.evaluateInsightsForUser(userId);
        return ResponseEntity.ok().build();
    }
}
