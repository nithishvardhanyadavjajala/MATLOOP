package com.loopora.loopora_backend.dto.response;

import com.loopora.loopora_backend.entity.enums.DirectExchangeStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public record DirectExchangeResponse(
        Long id,
        Long initiatorId,
        String initiatorName,
        String initiatorOrganization,
        Long receiverId,
        String receiverName,
        String receiverOrganization,
        Long offeredMaterialId,
        String offeredMaterialTitle,
        BigDecimal offeredQty,
        String offeredUnit,
        Long requestedMaterialId,
        String requestedMaterialTitle,
        BigDecimal requestedQty,
        String requestedUnit,
        BigDecimal monetaryDifference,
        String currency,
        String terms,
        String collectionArrangement,
        LocalDateTime pickupSlot,
        DirectExchangeStatus status,
        Long waitingOnUserId,
        boolean initiatorConfirmed,
        boolean receiverConfirmed,
        String disputeNotes,
        List<NegotiationEntry> negotiations,
        Instant createdAt,
        Instant updatedAt
) {
    public record NegotiationEntry(
            Long id,
            Long senderId,
            String senderName,
            String actionType,
            BigDecimal offeredQty,
            BigDecimal requestedQty,
            BigDecimal monetaryDifference,
            String terms,
            String collectionArrangement,
            String message,
            Instant createdAt
    ) {}
}
