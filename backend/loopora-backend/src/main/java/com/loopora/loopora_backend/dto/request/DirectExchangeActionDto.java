package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record DirectExchangeActionDto(
        @NotBlank(message = "Action is required")
        String action,

        @DecimalMin(value = "0.01", message = "Offered quantity must be positive")
        BigDecimal offeredQty,

        @DecimalMin(value = "0.01", message = "Requested quantity must be positive")
        BigDecimal requestedQty,

        BigDecimal monetaryDifference,

        String terms,

        @Size(max = 500)
        String collectionArrangement,

        LocalDateTime pickupSlot,

        String message
) {}
