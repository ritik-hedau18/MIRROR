package com.mirror.behavioral;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/behavioral")
public class BehavioralEventController {

    private final BehavioralEventService service;

    public BehavioralEventController(BehavioralEventService service) {
        this.service = service;
    }

    @PostMapping("/events")
    public ResponseEntity<Void> uploadEvents(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody List<BehavioralEvent> events) {
        UUID userId = UUID.fromString(jwt.getSubject());
        service.saveEventsBatch(userId, events);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/events")
    public ResponseEntity<List<BehavioralEvent>> getEvents(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok(service.getEventsForUser(userId));
    }
}

// minor tweak: update verification rules and configs
