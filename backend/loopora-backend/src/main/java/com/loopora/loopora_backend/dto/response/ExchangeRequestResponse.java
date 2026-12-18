package com.loopora.loopora_backend.dto.response;

import com.loopora.loopora_backend.entity.enums.MaterialCategory;
import com.loopora.loopora_backend.entity.enums.RequestStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ExchangeRequestResponse(
        Long id,
        Long listingId,
        String listingTitle,
        MaterialCategory listingCategory,
        String listingUnit,
        BigDecimal listingAvailableQty,
        Long supplierId,
        String supplierName,
        String supplierOrganization,
        Long buyerId,
        String buyerName,
        String buyerOrganization,
        BigDecimal requestedQty,
        BigDecimal agreedQty,
        BigDecimal quotedPrice,
        String proposedTerms,
        LocalDate preferredPickupDate,
        RequestStatus status,
        Long exchangeId,
        List<NegotiationResponse> negotiations,
        Instant createdAt,
        Instant updatedAt
) {}
