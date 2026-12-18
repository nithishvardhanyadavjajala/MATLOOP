package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record HandoverConfirmDto(
        @NotNull(message = "Confirmed quantity is required")
        @DecimalMin(value = "0.01", message = "Confirmed quantity must be positive")
        BigDecimal confirmedQty,

        String proofUrl,

        String notes
) {}
