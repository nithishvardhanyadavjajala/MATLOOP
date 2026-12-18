package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateExchangeRequestDto(
        @NotNull(message = "Requested quantity is required")
        @DecimalMin(value = "0.01", message = "Requested quantity must be positive")
        BigDecimal requestedQty,

        @DecimalMin(value = "0.00", message = "Quoted price cannot be negative")
        BigDecimal quotedPrice,

        String proposedTerms,

        LocalDate preferredPickupDate,

        String message
) {}
