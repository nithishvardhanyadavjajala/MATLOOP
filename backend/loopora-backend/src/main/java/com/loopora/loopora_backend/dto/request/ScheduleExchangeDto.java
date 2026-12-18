package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public record ScheduleExchangeDto(
        @NotNull(message = "Pickup slot date and time is required")
        LocalDateTime pickupSlot,

        @NotBlank(message = "Collection location is required")
        String collectionLocation,

        String scheduleNotes
) {}
