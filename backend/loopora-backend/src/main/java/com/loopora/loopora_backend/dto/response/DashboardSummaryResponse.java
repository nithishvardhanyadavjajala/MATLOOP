package com.loopora.loopora_backend.dto.response;

import java.math.BigDecimal;
import java.util.Map;

public record DashboardSummaryResponse(
        String role,
        Map<String, Object> metrics,
        BigDecimal verifiedQuantity,
        long unreadNotifications
) {}
