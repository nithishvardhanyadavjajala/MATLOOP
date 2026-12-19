package com.loopora.loopora_backend.dto.response;

import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.entity.enums.VerificationStatus;
import java.time.Instant;

public record UserProfileResponse(
        Long id,
        String name,
        String email,
        UserRole role,
        UserRole activeWorkspace,
        boolean canBuy,
        boolean canSupply,
        boolean emailVerified,
        String preferredLanguage,
        String organizationName,
        String businessType,
        String phone,
        String address,
        String city,
        String serviceArea,
        VerificationStatus verificationStatus,
        Instant createdAt
) {}
