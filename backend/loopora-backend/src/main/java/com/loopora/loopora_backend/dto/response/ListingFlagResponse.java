package com.loopora.loopora_backend.dto.response;

import com.loopora.loopora_backend.entity.enums.FlagReason;
import com.loopora.loopora_backend.entity.enums.FlagStatus;
import com.loopora.loopora_backend.entity.enums.MaterialStatus;
import java.time.Instant;
import java.time.LocalDateTime;

public record ListingFlagResponse(
        Long id,
        Long listingId,
        String listingTitle,
        MaterialStatus listingStatus,
        Long supplierId,
        String supplierOrganization,
        Long reporterId,
        String reporterName,
        Long verifierId,
        String verifierName,
        FlagReason reason,
        String description,
        FlagStatus status,
        String resolutionNotes,
        Instant createdAt,
        LocalDateTime resolvedAt
) {}
