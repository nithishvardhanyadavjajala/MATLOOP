package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CreateDirectExchangeDto(
        @NotNull(message = "Offered material ID is required")
        Long offeredMaterialId,

        @NotNull(message = "Offered quantity is required")
        @DecimalMin(value = "0.01", message = "Offered quantity must be positive")
        BigDecimal offeredQty,

        @NotNull(message = "Requested material ID is required")
        Long requestedMaterialId,

        @NotNull(message = "Requested quantity is required")
        @DecimalMin(value = "0.01", message = "Requested quantity must be positive")
        BigDecimal requestedQty,

        BigDecimal monetaryDifference,

        @Size(max = 10)
        String currency,

        @NotBlank(message = "Exchange terms are required")
        String terms,

        @Size(max = 500)
        String collectionArrangement,

        String message
) {}
