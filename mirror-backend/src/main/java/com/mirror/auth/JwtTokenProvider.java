package com.mirror.auth;

import com.mirror.user.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
public class JwtTokenProvider {

    private final JwtEncoder jwtEncoder;

    @Value("${app.jwt.expiration-ms:3600000}")
    private long accessTokenExpiryMs;

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long refreshTokenExpiryMs;

    public JwtTokenProvider(JwtEncoder jwtEncoder) {
        this.jwtEncoder = jwtEncoder;
    }

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("mirror-auth-server")
                .issuedAt(now)
                .expiresAt(now.plus(accessTokenExpiryMs, ChronoUnit.MILLIS))
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .build();
        return this.jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    public String generateRefreshToken(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("mirror-auth-server")
                .issuedAt(now)
                .expiresAt(now.plus(refreshTokenExpiryMs, ChronoUnit.MILLIS))
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .build();
        return this.jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }
}
