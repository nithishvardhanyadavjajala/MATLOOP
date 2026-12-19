package com.loopora.loopora_backend.dto.request;

import com.loopora.loopora_backend.entity.enums.DeliveryTrackingStatus;
import com.loopora.loopora_backend.entity.enums.FulfillmentMode;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateDeliveryTrackingDto(
        @NotNull(message = "Tracking status is required")
        DeliveryTrackingStatus status,

        FulfillmentMode fulfillmentMode,

        @Size(max = 120)
        String carrierName,

        @Size(max = 120)
        String trackingReference,

        @Size(max = 255)
        String locationNote,

        String notes
) {}
