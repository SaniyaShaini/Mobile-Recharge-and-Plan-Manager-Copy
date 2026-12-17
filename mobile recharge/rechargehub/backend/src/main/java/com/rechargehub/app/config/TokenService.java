package com.rechargehub.app.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;

@Component
public class TokenService {

    private static final long TOKEN_TTL_SECONDS = 60L * 60L * 24L;
    private final byte[] signingKey;

    public TokenService(@Value("${app.auth.token-secret:}") String configuredSecret) {
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            this.signingKey = configuredSecret.getBytes(StandardCharsets.UTF_8);
        } else {
            byte[] generated = new byte[32];
            new SecureRandom().nextBytes(generated);
            this.signingKey = generated;
        }
    }

    public record TokenClaims(int userId, String role, String email, long expiresAtEpoch) {}

    public String createToken(int userId, String role, String email) {
        long expiresAt = Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS;
        String payload = userId + "|" + role + "|" + email + "|" + expiresAt;
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(encodedPayload);
        return encodedPayload + "." + signature;
    }

    public TokenClaims verifyToken(String token) {
        if (token == null || !token.contains(".")) {
            return null;
        }
        String[] parts = token.split("\\.", 2);
        if (parts.length != 2) {
            return null;
        }
        String expectedSignature = sign(parts[0]);
        if (!MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                parts[1].getBytes(StandardCharsets.UTF_8))) {
            return null;
        }
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = decoded.split("\\|", 4);
            if (fields.length != 4) {
                return null;
            }
            int userId = Integer.parseInt(fields[0]);
            String role = fields[1];
            String email = fields[2];
            long expiresAt = Long.parseLong(fields[3]);
            if (Instant.now().getEpochSecond() > expiresAt) {
                return null;
            }
            return new TokenClaims(userId, role, email, expiresAt);
        } catch (Exception ex) {
            return null;
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign authentication token", ex);
        }
    }
}
