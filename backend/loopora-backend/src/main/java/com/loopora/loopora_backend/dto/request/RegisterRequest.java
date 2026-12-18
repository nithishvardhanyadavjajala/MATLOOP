package com.loopora.loopora_backend.dto.request;

import com.loopora.loopora_backend.entity.enums.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 120)
        String name,

        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 180)
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
        String password,

        @NotNull(message = "Role is required")
        UserRole role,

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
