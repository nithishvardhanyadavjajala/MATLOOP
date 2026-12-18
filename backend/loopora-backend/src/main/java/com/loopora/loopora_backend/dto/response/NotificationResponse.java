package com.loopora.loopora_backend.dto.response;

import com.loopora.loopora_backend.entity.enums.NotificationType;
import java.time.Instant;

public record NotificationResponse(
        Long id,
        String title,
        String message,
        NotificationType type,
        String referenceType,
        Long referenceId,
        boolean read,
        Instant createdAt
) {}
