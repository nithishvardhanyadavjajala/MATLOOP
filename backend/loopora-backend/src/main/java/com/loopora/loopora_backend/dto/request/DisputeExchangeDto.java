package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.NotBlank;

public record DisputeExchangeDto(
        @NotBlank(message = "Dispute reason is required")
        String reason,
        String notes,
        String photoUrl
) {
    public DisputeExchangeDto(String reason, String notes) {
        this(reason, notes, null);
    }
}
