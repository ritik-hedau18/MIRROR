package com.mirror.user;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Map<String, Object> getUserSettings(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return user.getSettingsJson();
    }

    @Transactional
    public Map<String, Object> updateUserSettings(UUID userId, Map<String, Object> settings) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        user.setSettingsJson(settings);
        userRepository.save(user);
        return user.getSettingsJson();
    }

    @Transactional
    public void hardDeleteUser(UUID userId) {
        // Deleting the user automatically deletes all references (events, vectors, weekly reports, etc.) 
        // in PostgreSQL due to ON DELETE CASCADE constraints.
        userRepository.deleteById(userId);
    }
}
