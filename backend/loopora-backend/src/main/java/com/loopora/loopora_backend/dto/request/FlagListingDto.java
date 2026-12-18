package com.loopora.loopora_backend.dto.request;

import com.loopora.loopora_backend.entity.enums.FlagReason;
import jakarta.validation.constraints.NotNull;

public record FlagListingDto(
        @NotNull(message = "Flag reason is required")
        FlagReason reason,
        String description
) {}
