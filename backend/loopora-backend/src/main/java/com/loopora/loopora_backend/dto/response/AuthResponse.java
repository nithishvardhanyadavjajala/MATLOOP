package com.loopora.loopora_backend.dto.response;

public record AuthResponse(
        String token,
        String refreshToken,
        String tokenType,
        long expiresInMs,
        boolean verificationRequired,
        String message,
        UserProfileResponse user
) {
    public AuthResponse(
            String token,
            String refreshToken,
            String tokenType,
            long expiresInMs,
            UserProfileResponse user) {
        this(token, refreshToken, tokenType, expiresInMs, false, null, user);
    }
}
