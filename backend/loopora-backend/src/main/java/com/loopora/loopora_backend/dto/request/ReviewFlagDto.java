package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.NotBlank;

public record ReviewFlagDto(
        @NotBlank(message = "Decision is required (APPROVE_LISTING or REJECT_LISTING)")
        String decision,
        String resolutionNotes
) {}
