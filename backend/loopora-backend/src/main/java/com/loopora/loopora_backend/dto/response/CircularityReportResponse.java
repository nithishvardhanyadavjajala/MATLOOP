package com.loopora.loopora_backend.dto.response;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record CircularityReportResponse(
        long totalListings,
        long activeListings,
        BigDecimal totalListedQuantity,
        BigDecimal totalRequestedQuantity,
        BigDecimal totalAcceptedQuantity,
        BigDecimal totalReservedQuantity,
        BigDecimal totalCompletedQuantity,
        BigDecimal totalVerifiedQuantity,
        long totalExchanges,
        long completedExchanges,
        long disputedExchanges,
        long verifiedExchanges,
        long openFlags,
        List<CategoryCircularityMetric> byCategory,
        List<PeriodCircularityMetric> byPeriod,
        Map<String, Long> exchangeStatusBreakdown,
        String measurementNote
) {
    public record CategoryCircularityMetric(
            String category,
            long listingCount,
            BigDecimal listedQuantity,
            BigDecimal reservedQuantity,
            BigDecimal completedQuantity,
            BigDecimal verifiedQuantity
    ) {}

    public record PeriodCircularityMetric(
            String period,
            long listingsCreated,
            long exchangesCompleted,
            long exchangesVerified,
            BigDecimal verifiedQuantity
    ) {}
}
