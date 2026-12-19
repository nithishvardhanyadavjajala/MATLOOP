package com.loopora.loopora_backend.dto.response;

import java.time.Instant;

public record AuditLogResponse(
        Long id,
        Long actorId,
        String actorEmail,
        String actorRole,
        String action,
        String resourceType,
        Long resourceId,
        String referenceCode,
        String previousState,
        String newState,
        String reason,
        Instant createdAt
) {}
