package com.loopora.loopora_backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record HandoverProofResponse(
        Long id,
        BigDecimal supplierQty,
        BigDecimal buyerQty,
        String proofUrl,
        String notes,
        boolean discrepancyDetected,
        LocalDateTime confirmedAt
) {}
