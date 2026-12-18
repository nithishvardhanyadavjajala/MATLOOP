package com.loopora.loopora_backend.dto.response;

import com.loopora.loopora_backend.entity.enums.ExchangeStatus;
import com.loopora.loopora_backend.entity.enums.MaterialCategory;
import com.loopora.loopora_backend.entity.enums.VerificationDecision;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public record ExchangeVerificationResponse(
        Long id,
        Long exchangeId,
        Long verifierId,
        String verifierName,
        VerificationDecision decision,
        BigDecimal verifiedQty,
        String notes,
        LocalDateTime verifiedAt
) {}
