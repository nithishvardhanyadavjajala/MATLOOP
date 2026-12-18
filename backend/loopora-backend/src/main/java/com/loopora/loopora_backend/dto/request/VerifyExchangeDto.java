package com.loopora.loopora_backend.dto.request;

import com.loopora.loopora_backend.entity.enums.VerificationDecision;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record VerifyExchangeDto(
        @NotNull(message = "Verification decision is required")
        VerificationDecision decision,

        @NotNull(message = "Verified quantity is required")
        @DecimalMin(value = "0.00", message = "Verified quantity cannot be negative")
        BigDecimal verifiedQty,

        String notes
) {}
