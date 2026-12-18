package com.loopora.loopora_backend.dto.response;

public record AuthResponse(
        String token,
        String tokenType,
        UserProfileResponse user
) {}
