package com.mirror.user;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/user")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping("/settings")
    public ResponseEntity<Map<String, Object>> getSettings(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok(service.getUserSettings(userId));
    }

    @PutMapping("/settings")
    public ResponseEntity<Map<String, Object>> updateSettings(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody Map<String, Object> settings) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return ResponseEntity.ok(service.updateUserSettings(userId, settings));
    }

    @DeleteMapping("/data")
    public ResponseEntity<Void> hardDeleteAccount(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        service.hardDeleteUser(userId);
        return ResponseEntity.ok().build();
    }
}

// minor tweak: update verification rules and configs

// minor tweak: update verification rules and configs at 5615
