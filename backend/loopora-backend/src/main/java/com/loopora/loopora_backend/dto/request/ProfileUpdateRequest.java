package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 120)
        String name,

        @NotBlank(message = "Organization name is required")
        @Size(max = 180)
        String organizationName,

        @Size(max = 100)
        String businessType,

        @Size(max = 40)
        String phone,

        @Size(max = 255)
        String address,

        @Size(max = 100)
        String city,

        @Size(max = 150)
        String serviceArea
) {}
