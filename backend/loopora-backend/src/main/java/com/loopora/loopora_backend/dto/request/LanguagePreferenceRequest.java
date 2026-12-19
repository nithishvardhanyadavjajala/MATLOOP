package com.loopora.loopora_backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record LanguagePreferenceRequest(
        @NotBlank(message = "Language code is required")
        @Pattern(regexp = "^(en|te|hi)$", message = "Supported languages are en, te, hi")
        String language
) {}
