package com.mirror.archetype;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/archetype")
public class ArchetypeController {

    private final ArchetypeService service;

    public ArchetypeController(ArchetypeService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<BehavioralArchetype> getArchetype(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return service.getArchetype(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/calculate")
    public ResponseEntity<BehavioralArchetype> calculateArchetype(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        BehavioralArchetype archetype = service.calculateAndSaveArchetype(userId);
        return ResponseEntity.ok(archetype);
    }
}
