package com.loopora.loopora_backend.dto.request;

import com.loopora.loopora_backend.entity.enums.UserRole;
import jakarta.validation.constraints.NotNull;

public record SwitchWorkspaceRequest(
        @NotNull(message = "Workspace role is required")
        UserRole workspace
) {}
