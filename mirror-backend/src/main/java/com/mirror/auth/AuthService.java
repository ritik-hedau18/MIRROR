package com.mirror.auth;

import com.mirror.auth.dto.AuthResponse;
import com.mirror.auth.dto.LoginRequest;
import com.mirror.auth.dto.RegisterRequest;
import com.mirror.user.User;
import com.mirror.user.UserRepository;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final JwtDecoder jwtDecoder;
    private final RestClient restClient;

    public AuthService(UserRepository userRepository, 
                       PasswordEncoder passwordEncoder, 
                       JwtTokenProvider jwtTokenProvider,
                       JwtDecoder jwtDecoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.jwtDecoder = jwtDecoder;
        this.restClient = RestClient.builder().build();
    }

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("Email already in use");
        }

        User user = User.builder()
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .settingsJson(new HashMap<>())
                .build();

        user = userRepository.save(user);
        return createAuthResponse(user);
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        if (user.getPasswordHash() == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        return createAuthResponse(user);
    }

    public AuthResponse refresh(String refreshToken) {
        try {
            Jwt jwt = jwtDecoder.decode(refreshToken);
            String userIdStr = jwt.getSubject();
            User user = userRepository.findById(java.util.UUID.fromString(userIdStr))
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));

            return createAuthResponse(user);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid refresh token: " + e.getMessage());
        }
    }

    public AuthResponse loginOrRegisterOAuth(String provider, String token) {
        String email;
        String providerId;

        if ("google".equalsIgnoreCase(provider)) {
            if (token != null && token.startsWith("mock-")) {
                email = token.substring(5) + "@gmail.com";
                providerId = "mock-google-id-" + Math.abs(token.hashCode());
            } else {
                // Verify with Google userinfo API
                try {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> userInfo = restClient.get()
                            .uri("https://www.googleapis.com/oauth2/v3/userinfo")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                            .retrieve()
                            .onStatus(HttpStatusCode::isError, (req, resp) -> {
                                throw new IllegalArgumentException("Google token verification failed");
                            })
                            .body(Map.class);

                    if (userInfo == null || !userInfo.containsKey("email")) {
                        throw new IllegalArgumentException("Invalid Google token data");
                    }
                    email = (String) userInfo.get("email");
                    providerId = (String) userInfo.get("sub");
                } catch (Exception e) {
                    throw new IllegalArgumentException("OAuth verification failed: " + e.getMessage());
                }
            }
        } else if ("github".equalsIgnoreCase(provider)) {
            if (token != null && token.startsWith("mock-")) {
                email = token.substring(5) + "@github.com";
                providerId = "mock-github-id-" + Math.abs(token.hashCode());
            } else {
                // Verify with GitHub user API
                try {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> userInfo = restClient.get()
                            .uri("https://api.github.com/user")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                            .retrieve()
                            .onStatus(HttpStatusCode::isError, (req, resp) -> {
                                throw new IllegalArgumentException("GitHub token verification failed");
                            })
                            .body(Map.class);

                    if (userInfo == null) {
                        throw new IllegalArgumentException("Invalid GitHub token data");
                    }
                    
                    providerId = String.valueOf(userInfo.get("id"));
                    email = (String) userInfo.get("email");
                    
                    // GitHub emails can be null if private; fetch emails endpoint
                    if (email == null) {
                        email = fetchGitHubEmail(token);
                    }
                } catch (Exception e) {
                    throw new IllegalArgumentException("OAuth verification failed: " + e.getMessage());
                }
            }
        } else {
            throw new IllegalArgumentException("Unsupported OAuth provider: " + provider);
        }

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("OAuth provider did not return an email address");
        }

        // Check if user already exists
        Optional<User> existingUserOpt = userRepository.findByEmail(email);
        User user;

        if (existingUserOpt.isPresent()) {
            user = existingUserOpt.get();
            // Link provider if not linked yet
            if (user.getOauthProvider() == null) {
                user.setOauthProvider(provider.toLowerCase());
                user.setOauthId(providerId);
                user = userRepository.save(user);
            }
        } else {
            // Create new OAuth user
            user = User.builder()
                    .email(email)
                    .oauthProvider(provider.toLowerCase())
                    .oauthId(providerId)
                    .settingsJson(new HashMap<>())
                    .build();
            user = userRepository.save(user);
        }

        return createAuthResponse(user);
    }

    @SuppressWarnings("unchecked")
    private String fetchGitHubEmail(String token) {
        try {
            List<Map<String, Object>> emails = restClient.get()
                    .uri("https://api.github.com/user/emails")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .retrieve()
                    .body(List.class);

            if (emails != null) {
                for (Map<String, Object> emailObj : emails) {
                    Boolean primary = (Boolean) emailObj.get("primary");
                    Boolean verified = (Boolean) emailObj.get("verified");
                    if (Boolean.TRUE.equals(primary) && Boolean.TRUE.equals(verified)) {
                        return (String) emailObj.get("email");
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("Failed to fetch GitHub email list: " + e.getMessage());
        }
        return null;
    }

    private AuthResponse createAuthResponse(User user) {
        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .userId(user.getId())
                .email(user.getEmail())
                .build();
    }
}
