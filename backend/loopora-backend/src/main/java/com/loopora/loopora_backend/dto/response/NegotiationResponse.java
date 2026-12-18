package com.loopora.loopora_backend.dto.response;

import com.loopora.loopora_backend.entity.enums.NegotiationAction;
import com.loopora.loopora_backend.entity.enums.UserRole;
import java.math.BigDecimal;
import java.time.Instant;

public record NegotiationResponse(
        Long id,
        Long senderId,
        String senderName,
        UserRole senderRole,
        NegotiationAction actionType,
        BigDecimal proposedQty,
        BigDecimal proposedPrice,
        String proposedTerms,
        String message,
        Instant createdAt
) {}
