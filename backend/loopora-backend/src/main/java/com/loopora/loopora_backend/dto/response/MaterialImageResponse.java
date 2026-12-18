package com.loopora.loopora_backend.dto.response;

public record MaterialImageResponse(
        Long id,
        String fileUrl,
        String fileName,
        int displayOrder
) {}
