package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;

public record RequestActionDto(
        @NotBlank(message = "Action is required (ACCEPT, REJECT, COUNTER, CANCEL)")
        String action,

        @DecimalMin(value = "0.01", message = "Proposed quantity must be positive")
        BigDecimal proposedQty,

        @DecimalMin(value = "0.00", message = "Proposed price cannot be negative")
        BigDecimal proposedPrice,

        String proposedTerms,

        String message
) {}
