package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.DisputeExchangeDto;
import com.loopora.loopora_backend.dto.request.HandoverConfirmDto;
import com.loopora.loopora_backend.dto.request.ScheduleExchangeDto;
import com.loopora.loopora_backend.dto.response.ExchangeResponse;
import com.loopora.loopora_backend.dto.response.ExchangeVerificationResponse;
import com.loopora.loopora_backend.dto.response.HandoverProofResponse;
import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.DeliveryTrackingStatus;
import com.loopora.loopora_backend.entity.enums.ExchangeStatus;
import com.loopora.loopora_backend.entity.enums.MaterialStatus;
import com.loopora.loopora_backend.entity.enums.NotificationType;
import com.loopora.loopora_backend.entity.enums.PricingMode;
import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.BusinessProfileRepository;
import com.loopora.loopora_backend.repository.ExchangeRepository;
import com.loopora.loopora_backend.repository.ExchangeVerificationRepository;
import com.loopora.loopora_backend.repository.HandoverProofRepository;
import com.loopora.loopora_backend.repository.MaterialRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class ExchangeService {

    private final ExchangeRepository exchangeRepository;
    private final HandoverProofRepository handoverProofRepository;
    private final ExchangeVerificationRepository verificationRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final MaterialRepository materialRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final DeliveryService deliveryService;
    private final ApplicationEventPublisher eventPublisher;
    private final AuditLogService auditLogService;

    public ExchangeService(
            ExchangeRepository exchangeRepository,
            HandoverProofRepository handoverProofRepository,
            ExchangeVerificationRepository verificationRepository,
            BusinessProfileRepository businessProfileRepository,
            MaterialRepository materialRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            DeliveryService deliveryService,
            ApplicationEventPublisher eventPublisher,
            AuditLogService auditLogService) {
        this.exchangeRepository = exchangeRepository;
        this.handoverProofRepository = handoverProofRepository;
        this.verificationRepository = verificationRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.materialRepository = materialRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.deliveryService = deliveryService;
        this.eventPublisher = eventPublisher;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ExchangeResponse scheduleCollection(Long userId, Long exchangeId, ScheduleExchangeDto dto) {
        Exchange exchange = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));

        boolean isSupplier = exchange.getSupplier().getId().equals(userId);
        boolean isBuyer = exchange.getBuyer().getId().equals(userId);
        if (!isSupplier && !isBuyer) {
            throw new ForbiddenOperationException("Only exchange participants can schedule collection");
        }
        if (exchange.getStatus() != ExchangeStatus.RESERVED && exchange.getStatus() != ExchangeStatus.SCHEDULED) {
            throw new ConflictException("Collection can only be scheduled for RESERVED or SCHEDULED exchanges");
        }
        if (dto.pickupSlot().isBefore(LocalDateTime.now().minusMinutes(5))) {
            throw new BusinessValidationException("Pickup slot cannot be in the past");
        }

        boolean isReschedule = exchange.getPickupSlot() != null;
        exchange.setPickupSlot(dto.pickupSlot());
        exchange.setCollectionLocation(dto.collectionLocation().trim());
        exchange.setScheduleNotes(dto.scheduleNotes());
        exchange.setStatus(ExchangeStatus.SCHEDULED);
        exchange.setScheduleVersion(exchange.getScheduleVersion() + 1);
        exchange.setOtpVerifiedAt(null);
        exchange = exchangeRepository.save(exchange);

        if (isReschedule) {
            deliveryService.invalidateActiveOtps(exchange.getId());
            deliveryService.recordSystemTrackingEvent(
                    exchange, DeliveryTrackingStatus.RESCHEDULED,
                    "Rescheduled pickup slot to " + dto.pickupSlot() + " at " + dto.collectionLocation(),
                    exchange.getSupplier().getId().equals(userId) ? exchange.getSupplier() : exchange.getBuyer()
            );
        } else {
            deliveryService.recordSystemTrackingEvent(
                    exchange, DeliveryTrackingStatus.ACCEPTED,
                    "Collection scheduled for " + dto.pickupSlot() + " at " + dto.collectionLocation(),
                    exchange.getSupplier().getId().equals(userId) ? exchange.getSupplier() : exchange.getBuyer()
            );
        }
        exchange = exchangeRepository.save(exchange);

        User otherParty = isSupplier ? exchange.getBuyer() : exchange.getSupplier();
        String subjectPrefix = isReschedule ? "Collection rescheduled" : "Collection scheduled";
        notificationService.notifyUser(
                otherParty,
                subjectPrefix,
                "Pickup for " + exchange.getListing().getTitle() + " is scheduled for " + dto.pickupSlot() + " at " + dto.collectionLocation(),
                NotificationType.COLLECTION_SCHEDULED,
                "EXCHANGE",
                exchange.getId()
        );
        Map<String, String> schedVars = Map.ofEntries(
                Map.entry("exchangeId", String.valueOf(exchange.getId())),
                Map.entry("materialTitle", exchange.getListing().getTitle()),
                Map.entry("category", exchange.getListing().getCategory().name()),
                Map.entry("quantity", exchange.getAgreedQty() + " " + exchange.getListing().getUnit()),
                Map.entry("supplierOrg", orgHelperName(exchange.getSupplier())),
                Map.entry("buyerOrg", orgHelperName(exchange.getBuyer())),
                Map.entry("schedule", dto.pickupSlot().toString()),
                Map.entry("location", dto.collectionLocation().trim()),
                Map.entry("status", exchange.getStatus().name()),
                Map.entry("nextAction", isReschedule
                        ? "Confirm the updated collection slot; any prior OTP has been invalidated"
                        : "Review pickup slot details and prepare handover")
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                isReschedule ? "EXCHANGE_RESCHEDULED" : "COLLECTION_SCHEDULED",
                otherParty.getEmail(),
                otherParty.getName(),
                otherParty.getPreferredLanguage(),
                "SCHED_" + exchange.getId() + "_v" + exchange.getScheduleVersion() + "_" + System.nanoTime(),
                subjectPrefix + ": Exchange #" + exchange.getId(),
                "Collection for \"" + exchange.getListing().getTitle() + "\" (" + exchange.getAgreedQty() + " "
                        + exchange.getListing().getUnit() + ") has been " + (isReschedule ? "rescheduled" : "scheduled")
                        + " for " + dto.pickupSlot() + " at " + dto.collectionLocation() + ".",
                schedVars
        ));

        return toResponse(exchange);
    }

    @Transactional
    public ExchangeResponse confirmHandover(Long userId, Long exchangeId, HandoverConfirmDto dto) {
        Exchange exchange = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isSupplier = exchange.getSupplier().getId().equals(userId);
        boolean isBuyer = exchange.getBuyer().getId().equals(userId);
        if (!isSupplier && !isBuyer) {
            throw new ForbiddenOperationException("Only exchange participants can confirm handover");
        }

        if (exchange.getStatus() == ExchangeStatus.COMPLETED
                || exchange.getStatus() == ExchangeStatus.VERIFIED
                || exchange.getStatus() == ExchangeStatus.CANCELLED
                || exchange.getStatus() == ExchangeStatus.DISPUTED) {
            throw new ConflictException("Handover cannot be confirmed when exchange status is " + exchange.getStatus());
        }

        LocalDateTime now = LocalDateTime.now();
        if (exchange.getFulfillmentMode() == com.loopora.loopora_backend.entity.enums.FulfillmentMode.COURIER_SHIPPING
                && isSupplier
                && exchange.getOtpVerifiedAt() == null) {
            throw new ConflictException("Please verify the buyer's 6-digit handover OTP before confirming handover");
        }
        if (isSupplier) {
            exchange.setSupplierConfirmed(true);
            exchange.setSupplierConfirmedQty(dto.confirmedQty());
            exchange.setSupplierConfirmedAt(now);
        } else {
            exchange.setBuyerConfirmed(true);
            exchange.setBuyerConfirmedQty(dto.confirmedQty());
            exchange.setBuyerConfirmedAt(now);
        }

        HandoverProof proof = handoverProofRepository.findByExchangeId(exchangeId)
                .orElseGet(() -> {
                    HandoverProof p = new HandoverProof();
                    p.setExchange(exchange);
                    return p;
                });
        proof.setSubmittedBy(actor);
        if (exchange.getFulfillmentMode() == com.loopora.loopora_backend.entity.enums.FulfillmentMode.COURIER_SHIPPING
                && isSupplier
                && exchange.getOtpVerifiedAt() == null) {
            throw new ConflictException("Please verify the buyer's 6-digit handover OTP before confirming handover");
        }
        if (isSupplier) {
            proof.setSupplierQty(dto.confirmedQty());
        } else {
            proof.setBuyerQty(dto.confirmedQty());
        }
        if (dto.proofUrl() != null && !dto.proofUrl().isBlank()) {
            proof.setProofUrl(dto.proofUrl().trim());
        }
        if (dto.notes() != null && !dto.notes().isBlank()) {
            String existing = proof.getNotes() != null ? proof.getNotes() + "\n" : "";
            proof.setNotes(existing + actor.getRole().name() + ": " + dto.notes().trim());
        }

        if (exchange.isSupplierConfirmed() && exchange.isBuyerConfirmed()) {
            boolean quantitiesMatch = exchange.getSupplierConfirmedQty() != null
                    && exchange.getBuyerConfirmedQty() != null
                    && exchange.getSupplierConfirmedQty().compareTo(exchange.getBuyerConfirmedQty()) == 0;

            if (quantitiesMatch) {
                proof.setDiscrepancyDetected(false);
                proof.setConfirmedAt(now);
                exchange.setStatus(ExchangeStatus.COMPLETED);
                exchange.setCompletedAt(now);
                exchange.setTrackingStatus(DeliveryTrackingStatus.HANDOVER_SUCCESSFUL);
                deliveryService.recordSystemTrackingEvent(exchange, DeliveryTrackingStatus.HANDOVER_SUCCESSFUL,
                        "Two-party handover confirmed for " + exchange.getBuyerConfirmedQty() + " " + exchange.getListing().getUnit(), actor);

                notificationService.notifyUser(
                        exchange.getSupplier(),
                        "Handover completed",
                        "Both parties confirmed " + exchange.getBuyerConfirmedQty() + " " + exchange.getListing().getUnit() + " for Exchange #" + exchange.getId(),
                        NotificationType.HANDOVER_CONFIRMED,
                        "EXCHANGE",
                        exchange.getId()
                );
                notificationService.notifyUser(
                        exchange.getBuyer(),
                        "Collection completed",
                        "Both parties confirmed " + exchange.getBuyerConfirmedQty() + " " + exchange.getListing().getUnit() + " for Exchange #" + exchange.getId(),
                        NotificationType.HANDOVER_CONFIRMED,
                        "EXCHANGE",
                        exchange.getId()
                );
                notificationService.notifyVerifiers(
                        "Exchange ready for verification",
                        "Exchange #" + exchange.getId() + " (" + exchange.getListing().getTitle() + ") is completed and awaiting verification",
                        NotificationType.HANDOVER_CONFIRMED,
                        "EXCHANGE",
                        exchange.getId()
                );
                eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                        "HANDOVER_COMPLETED",
                        exchange.getSupplier().getEmail(),
                        exchange.getSupplier().getName(),
                        exchange.getSupplier().getPreferredLanguage(),
                        "HANDOVER_DONE_SUP_" + exchange.getId(),
                        "Handover Completed: Exchange #" + exchange.getId(),
                        "Both parties confirmed " + exchange.getBuyerConfirmedQty() + " " + exchange.getListing().getUnit()
                                + " for " + exchange.getListing().getTitle() + ". Awaiting final network verification.",
                        java.util.Map.of("exchangeId", String.valueOf(exchange.getId()))
                ));
                eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                        "HANDOVER_COMPLETED",
                        exchange.getBuyer().getEmail(),
                        exchange.getBuyer().getName(),
                        exchange.getBuyer().getPreferredLanguage(),
                        "HANDOVER_DONE_BUY_" + exchange.getId(),
                        "Collection Completed: Exchange #" + exchange.getId(),
                        "Both parties confirmed " + exchange.getBuyerConfirmedQty() + " " + exchange.getListing().getUnit()
                                + " for " + exchange.getListing().getTitle() + ". Awaiting final network verification.",
                        java.util.Map.of("exchangeId", String.valueOf(exchange.getId()))
                ));
            } else {
                proof.setDiscrepancyDetected(true);
                exchange.setStatus(ExchangeStatus.DISPUTED);
                exchange.setTrackingStatus(DeliveryTrackingStatus.DISPUTED);
                deliveryService.recordSystemTrackingEvent(exchange, DeliveryTrackingStatus.DISPUTED,
                        "Quantity mismatch detected during two-party handover", actor);

                String msg = "Quantity mismatch on Exchange #" + exchange.getId()
                        + " (Supplier: " + exchange.getSupplierConfirmedQty()
                        + ", Buyer: " + exchange.getBuyerConfirmedQty() + "). Flagged for verifier review.";
                notificationService.notifyUser(exchange.getSupplier(), "Quantity discrepancy detected", msg, NotificationType.DISPUTE_OPENED, "EXCHANGE", exchange.getId());
                notificationService.notifyUser(exchange.getBuyer(), "Quantity discrepancy detected", msg, NotificationType.DISPUTE_OPENED, "EXCHANGE", exchange.getId());
                notificationService.notifyVerifiers("Disputed exchange requires review", msg, NotificationType.DISPUTE_OPENED, "EXCHANGE", exchange.getId());
                eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                        "QUANTITY_DISCREPANCY",
                        exchange.getSupplier().getEmail(),
                        exchange.getSupplier().getName(),
                        exchange.getSupplier().getPreferredLanguage(),
                        "DISCREPANCY_SUP_" + exchange.getId(),
                        "Quantity Discrepancy Detected: Exchange #" + exchange.getId(),
                        msg,
                        java.util.Map.of("exchangeId", String.valueOf(exchange.getId()))
                ));
                eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                        "QUANTITY_DISCREPANCY",
                        exchange.getBuyer().getEmail(),
                        exchange.getBuyer().getName(),
                        exchange.getBuyer().getPreferredLanguage(),
                        "DISCREPANCY_BUY_" + exchange.getId(),
                        "Quantity Discrepancy Detected: Exchange #" + exchange.getId(),
                        msg,
                        java.util.Map.of("exchangeId", String.valueOf(exchange.getId()))
                ));
            }
        } else {
            exchange.setStatus(isSupplier ? ExchangeStatus.SUPPLIER_HANDED_OVER : ExchangeStatus.BUYER_COLLECTED);
            User otherParty = isSupplier ? exchange.getBuyer() : exchange.getSupplier();
            String msg = actor.getName() + " confirmed " + dto.confirmedQty() + " " + exchange.getListing().getUnit() + ". Please submit your confirmation.";
            notificationService.notifyUser(
                    otherParty,
                    "Partner confirmed handover",
                    msg,
                    NotificationType.HANDOVER_CONFIRMED,
                    "EXCHANGE",
                    exchange.getId(),
                    "/exchanges?exchangeId=" + exchange.getId(),
                    "HANDOVER_PARTIAL_" + exchange.getId() + "_" + otherParty.getId()
            );
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    "HANDOVER_REMINDER",
                    otherParty.getEmail(),
                    otherParty.getName(),
                    otherParty.getPreferredLanguage(),
                    "HANDOVER_PARTIAL_MAIL_" + exchange.getId() + "_" + otherParty.getId(),
                    "Action Required: Confirm Handover for Exchange #" + exchange.getId(),
                    "Hello " + otherParty.getName() + ",\n\n" + msg,
                    java.util.Map.of("exchangeId", String.valueOf(exchange.getId()), "status", exchange.getStatus().name())
            ));
        }

        handoverProofRepository.save(proof);
        Exchange saved = exchangeRepository.save(exchange);
        saved.setHandoverProof(proof);
        if (saved.getStatus() == ExchangeStatus.COMPLETED || saved.getStatus() == ExchangeStatus.DISPUTED) {
            auditLogService.record(actor, "EXCHANGE_" + saved.getStatus().name(), "EXCHANGE", saved.getId(),
                    "EX-" + saved.getId(), "SCHEDULED", saved.getStatus().name(), dto.notes());
        }
        return toResponse(saved);
    }

    @Transactional
    public ExchangeResponse raiseDispute(Long userId, Long exchangeId, DisputeExchangeDto dto) {
        Exchange exchange = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!exchange.getBuyer().getId().equals(userId)) {
            throw new ForbiddenOperationException("Only the buyer can raise a dispute or product feedback on an order");
        }
        boolean receivedOrHandedOver = exchange.isBuyerConfirmed()
                || exchange.isSupplierConfirmed()
                || exchange.getStatus() == ExchangeStatus.COMPLETED
                || exchange.getStatus() == ExchangeStatus.SUPPLIER_HANDED_OVER
                || exchange.getStatus() == ExchangeStatus.BUYER_COLLECTED
                || exchange.getTrackingStatus() == DeliveryTrackingStatus.HANDOVER_SUCCESSFUL;
        if (!receivedOrHandedOver) {
            throw new ConflictException("Buyers can raise a dispute or product feedback only after receiving or handover");
        }
        if (exchange.getStatus() == ExchangeStatus.VERIFIED || exchange.getStatus() == ExchangeStatus.CANCELLED) {
            throw new ConflictException("Cannot dispute a finalized exchange");
        }
        if (dto.photoUrl() == null || dto.photoUrl().isBlank()) {
            throw new BusinessValidationException("Please upload a photo of the received product to raise a dispute");
        }

        String prev = exchange.getStatus().name();
        exchange.setStatus(ExchangeStatus.DISPUTED);
        exchange.setTrackingStatus(DeliveryTrackingStatus.DISPUTED);
        exchange.setDisputePhotoUrl(dto.photoUrl().trim());
        exchange.setDisputeReason(dto.reason().trim());
        exchange.setDisputeNotes(dto.notes() != null ? dto.notes().trim() : null);
        exchange.setDisputeRaisedAt(Instant.now());
        exchange.setDisputeEscalationLevel(0);
        deliveryService.recordSystemTrackingEvent(
                exchange, DeliveryTrackingStatus.DISPUTED,
                "Dispute raised by " + actor.getName() + ": " + dto.reason(), actor);

        HandoverProof proof = handoverProofRepository.findByExchangeId(exchangeId)
                .orElseGet(() -> {
                    HandoverProof p = new HandoverProof();
                    p.setExchange(exchange);
                    return p;
                });
        proof.setDiscrepancyDetected(true);
        proof.setProofUrl(dto.photoUrl().trim());
        String detail = "DISPUTE (" + actor.getRole() + "): " + dto.reason()
                + (dto.notes() != null && !dto.notes().isBlank() ? " - " + dto.notes() : "");
        proof.setNotes(proof.getNotes() != null ? proof.getNotes() + "\n" + detail : detail);
        handoverProofRepository.save(proof);

        Exchange saved = exchangeRepository.save(exchange);
        saved.setHandoverProof(proof);

        User otherParty = exchange.getSupplier().getId().equals(userId) ? exchange.getBuyer() : exchange.getSupplier();
        String msg = "Exchange #" + exchange.getId() + " disputed by " + actor.getName() + ": " + dto.reason();
        notificationService.notifyUser(
                otherParty,
                "Exchange dispute opened",
                msg,
                NotificationType.DISPUTE,
                "EXCHANGE",
                exchange.getId(),
                "/exchanges?exchangeId=" + exchange.getId(),
                "EX_DISPUTE_PARTNER_" + exchange.getId()
        );
        notificationService.notifyVerifiers(
                "Exchange dispute opened",
                msg,
                NotificationType.DISPUTE,
                "EXCHANGE",
                exchange.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "EXCHANGE_DISPUTE",
                otherParty.getEmail(),
                otherParty.getName(),
                otherParty.getPreferredLanguage(),
                "EX_DISPUTE_MAIL_PARTNER_" + exchange.getId(),
                "Dispute Opened on Exchange #" + exchange.getId(),
                "Hello " + otherParty.getName() + ",\n\n" + msg,
                java.util.Map.of("exchangeId", String.valueOf(exchange.getId()), "status", "DISPUTED")
        ));
        for (User v : userRepository.findByRole(UserRole.NETWORK_VERIFIER)) {
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    "EXCHANGE_DISPUTE",
                    v.getEmail(),
                    v.getName(),
                    v.getPreferredLanguage(),
                    "EX_DISPUTE_MAIL_VER_" + exchange.getId() + "_" + v.getId(),
                    "Verifier Review Required: Disputed Exchange #" + exchange.getId(),
                    msg,
                    java.util.Map.of("exchangeId", String.valueOf(exchange.getId()), "status", "DISPUTED")
            ));
        }
        auditLogService.record(actor, "EXCHANGE_DISPUTED", "EXCHANGE", exchange.getId(),
                "EX-" + exchange.getId(), prev, "DISPUTED", dto.reason());
        return toResponse(saved);
    }

    @Transactional
    public ExchangeResponse respondToDispute(Long supplierId, Long exchangeId, String action, String responseMessage) {
        Exchange exchange = exchangeRepository.findByIdForUpdate(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        User supplier = userRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!exchange.getSupplier().getId().equals(supplierId)) {
            throw new ForbiddenOperationException("Only the supplying organization can respond to this dispute");
        }
        if (exchange.getStatus() != ExchangeStatus.DISPUTED) {
            throw new ConflictException("Exchange is not currently in DISPUTED status");
        }
        if (responseMessage == null || responseMessage.isBlank()) {
            throw new BusinessValidationException("Response message is required");
        }

        String normalizedAction = (action != null && !action.isBlank())
                ? action.trim().toUpperCase(java.util.Locale.ROOT)
                : "REPLACE_EXCHANGE";
        if (!List.of("REPLACE_EXCHANGE", "ISSUE_REFUND", "CONTEST").contains(normalizedAction)) {
            throw new BusinessValidationException("Action must be REPLACE_EXCHANGE, ISSUE_REFUND, or CONTEST");
        }

        exchange.setSupplierDisputeAction(normalizedAction);
        exchange.setSupplierDisputeResponse(responseMessage.trim());
        exchange.setSupplierRespondedAt(Instant.now());
        Exchange saved = exchangeRepository.save(exchange);

        String msg = "Supplier " + supplier.getName() + " responded to Dispute on Exchange #" + exchangeId
                + " (" + normalizedAction + "): " + responseMessage.trim();
        notificationService.notifyUser(
                exchange.getBuyer(),
                "Supplier responded to your dispute",
                msg,
                NotificationType.DISPUTE,
                "EXCHANGE",
                exchangeId,
                "/exchanges?exchangeId=" + exchangeId,
                null
        );
        notificationService.notifyVerifiers(
                "Supplier responded to Dispute EX-" + exchangeId,
                msg,
                NotificationType.DISPUTE,
                "EXCHANGE",
                exchangeId
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "EXCHANGE_DISPUTE",
                exchange.getBuyer().getEmail(),
                exchange.getBuyer().getName(),
                exchange.getBuyer().getPreferredLanguage(),
                "DISPUTE_SUP_RESP_" + exchangeId + "_" + System.nanoTime(),
                "Supplier Response on Disputed Exchange #" + exchangeId,
                msg,
                Map.of(
                        "exchangeId", String.valueOf(exchangeId),
                        "materialTitle", exchange.getListing().getTitle(),
                        "status", "SUPPLIER_RESPONDED (" + normalizedAction + ")",
                        "nextAction", "Network Verifier will review supplier response and finalize resolution"
                )
        ));
        auditLogService.record(supplier, "SUPPLIER_DISPUTE_RESPONSE", "EXCHANGE", exchangeId,
                "EX-" + exchangeId, "DISPUTED", normalizedAction, responseMessage.trim());
        return toResponse(saved);
    }

    @Transactional
    public ExchangeResponse cancelExchange(Long userId, Long exchangeId, String reason) {
        Exchange exchange = exchangeRepository.findByIdForUpdate(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isSupplier = exchange.getSupplier().getId().equals(userId);
        boolean isBuyer = exchange.getBuyer().getId().equals(userId);
        if (!isSupplier && !isBuyer) {
            throw new ForbiddenOperationException("Only exchange participants can cancel a delivery");
        }
        if (exchange.getStatus() == ExchangeStatus.COMPLETED
                || exchange.getStatus() == ExchangeStatus.VERIFIED
                || exchange.getStatus() == ExchangeStatus.CANCELLED) {
            throw new ConflictException("Exchange cannot be cancelled in status " + exchange.getStatus());
        }

        String prev = exchange.getStatus().name();
        String cancelReason = (reason != null && !reason.isBlank())
                ? reason.trim()
                : (isSupplier ? "Cancelled by supplier before handover" : "Cancelled by buyer before handover");

        Material listing = materialRepository.findByIdForUpdate(exchange.getListing().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
        BigDecimal nextReserved = listing.getReservedQuantity().subtract(exchange.getAgreedQty()).max(BigDecimal.ZERO);
        listing.setReservedQuantity(nextReserved);
        listing.setAvailableQuantity(listing.getAvailableQuantity().add(exchange.getAgreedQty()));
        if (listing.getStatus() == MaterialStatus.EXHAUSTED || listing.getStatus() == MaterialStatus.PARTIALLY_RESERVED) {
            listing.setStatus(nextReserved.compareTo(BigDecimal.ZERO) > 0
                    ? MaterialStatus.PARTIALLY_RESERVED
                    : MaterialStatus.ACTIVE);
        }
        materialRepository.save(listing);

        exchange.setStatus(ExchangeStatus.CANCELLED);
        exchange.setTrackingStatus(DeliveryTrackingStatus.CANCELLED);
        deliveryService.invalidateActiveOtps(exchangeId);
        deliveryService.recordSystemTrackingEvent(
                exchange, DeliveryTrackingStatus.CANCELLED,
                "Cancelled by " + actor.getName() + ": " + cancelReason, actor);
        Exchange saved = exchangeRepository.save(exchange);

        String qtyDisplay = exchange.getAgreedQty() + " " + listing.getUnit();
        User otherParty = isSupplier ? exchange.getBuyer() : exchange.getSupplier();
        String msg = "Exchange #" + exchangeId + " (" + listing.getTitle() + ", " + qtyDisplay
                + ") was cancelled by " + actor.getName() + ". Reason: " + cancelReason + ". Reserved stock has been released.";

        Map<String, String> vars = Map.of(
                "exchangeId", String.valueOf(exchangeId),
                "materialTitle", listing.getTitle(),
                "quantity", qtyDisplay,
                "status", "CANCELLED",
                "nextAction", "Explore alternative reusable lots or review updated inventory in MATLOOP"
        );
        for (User recipient : List.of(otherParty, actor)) {
            notificationService.notifyUser(
                    recipient,
                    "Exchange #" + exchangeId + " cancelled",
                    msg,
                    NotificationType.EXCHANGE,
                    "EXCHANGE",
                    exchangeId,
                    "/exchanges?exchangeId=" + exchangeId,
                    "EX_CANCEL_" + exchangeId + "_" + recipient.getId()
            );
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    "EXCHANGE_CANCELLED",
                    recipient.getEmail(),
                    recipient.getName(),
                    recipient.getPreferredLanguage(),
                    "EX_CANCEL_MAIL_" + exchangeId + "_" + recipient.getId(),
                    "Exchange Cancelled & Stock Released: Exchange #" + exchangeId,
                    "Hello " + recipient.getName() + ",\n\n" + msg,
                    vars
            ));
        }

        auditLogService.record(actor, "EXCHANGE_CANCELLED", "EXCHANGE", exchangeId,
                "EX-" + exchangeId, prev, "CANCELLED", cancelReason);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ExchangeResponse> getExchangesForUser(Long userId, UserRole role) {
        List<Exchange> exchanges = switch (role) {
            case SUPPLIER -> exchangeRepository.findBySupplierIdOrderByCreatedAtDesc(userId);
            case BUYER -> exchangeRepository.findByBuyerIdOrderByCreatedAtDesc(userId);
            case NETWORK_VERIFIER -> exchangeRepository.findAllByOrderByCreatedAtDesc().stream()
                    .filter(ex -> ex.getStatus() == ExchangeStatus.COMPLETED
                            || ex.getStatus() == ExchangeStatus.DISPUTED
                            || ex.getStatus() == ExchangeStatus.VERIFIED
                            || ex.getStatus() == ExchangeStatus.CANCELLED)
                    .toList();
        };
        return exchanges.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ExchangeResponse getExchangeById(Long userId, UserRole role, Long exchangeId) {
        Exchange exchange = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        boolean isVerifierAllowed = role == UserRole.NETWORK_VERIFIER
                && (exchange.getStatus() == ExchangeStatus.COMPLETED
                || exchange.getStatus() == ExchangeStatus.DISPUTED
                || exchange.getStatus() == ExchangeStatus.VERIFIED
                || exchange.getStatus() == ExchangeStatus.CANCELLED);
        boolean allowed = isVerifierAllowed
                || exchange.getSupplier().getId().equals(userId)
                || exchange.getBuyer().getId().equals(userId);
        if (!allowed) {
            throw new ForbiddenOperationException("You do not have access to this exchange");
        }
        return toResponse(exchange);
    }

    private String orgHelperName(User u) {
        return businessProfileRepository.findByUserId(u.getId())
                .map(BusinessProfile::getOrganizationName)
                .filter(s -> !s.isBlank())
                .orElse(u.getName());
    }

    public ExchangeResponse toResponse(Exchange ex) {
        String supplierOrg = businessProfileRepository.findByUserId(ex.getSupplier().getId())
                .map(BusinessProfile::getOrganizationName).orElse(ex.getSupplier().getName());
        String buyerOrg = businessProfileRepository.findByUserId(ex.getBuyer().getId())
                .map(BusinessProfile::getOrganizationName).orElse(ex.getBuyer().getName());

        HandoverProof proof = handoverProofRepository.findByExchangeId(ex.getId()).orElse(ex.getHandoverProof());
        HandoverProofResponse proofDto = proof != null
                ? new HandoverProofResponse(
                        proof.getId(), proof.getSupplierQty(), proof.getBuyerQty(),
                        proof.getProofUrl(), proof.getNotes(), proof.isDiscrepancyDetected(), proof.getConfirmedAt())
                : null;

        List<ExchangeVerificationResponse> verifications = verificationRepository.findByExchangeIdOrderByVerifiedAtDesc(ex.getId())
                .stream()
                .map(v -> new ExchangeVerificationResponse(
                        v.getId(), ex.getId(), v.getVerifier().getId(), v.getVerifier().getName(),
                        v.getDecision(), v.getVerifiedQty(), v.getNotes(), v.getVerifiedAt()))
                .toList();

        return new ExchangeResponse(
                ex.getId(),
                ex.getRequest().getId(),
                ex.getListing().getId(),
                ex.getListing().getTitle(),
                ex.getListing().getCategory(),
                ex.getListing().getUnit(),
                ex.getListing().getDimensions(),
                ex.getListing().getPricingMode() != null ? ex.getListing().getPricingMode() : PricingMode.FREE,
                ex.getListing().getUnitPrice(),
                ex.getListing().getCurrency() != null ? ex.getListing().getCurrency() : "INR",
                ex.getRequest().getQuotedPrice(),
                ex.getRequest().getPreferredPickupDate(),
                ex.getSupplier().getId(),
                ex.getSupplier().getName(),
                supplierOrg,
                ex.getBuyer().getId(),
                ex.getBuyer().getName(),
                buyerOrg,
                ex.getAgreedQty(),
                ex.getPickupSlot(),
                ex.getCollectionLocation(),
                ex.getScheduleNotes(),
                ex.isSupplierConfirmed(),
                ex.getSupplierConfirmedQty(),
                ex.getSupplierConfirmedAt(),
                ex.isBuyerConfirmed(),
                ex.getBuyerConfirmedQty(),
                ex.getBuyerConfirmedAt(),
                ex.getVerifiedQty(),
                ex.getStatus(),
                ex.getTrackingStatus(),
                ex.getFulfillmentMode(),
                ex.getCarrierName(),
                ex.getTrackingReference(),
                ex.getTrackingUpdatedAt(),
                ex.getOtpVerifiedAt() != null,
                ex.getOtpVerifiedAt(),
                ex.getCompletedAt(),
                proofDto,
                verifications,
                ex.getDisputePhotoUrl(),
                ex.getDisputeReason(),
                ex.getDisputeNotes(),
                ex.getDisputeRaisedAt(),
                ex.getVerifierIntimatedAt(),
                ex.getVerifierIntimationMessage(),
                ex.getVerifierRequestedResolution(),
                ex.getSupplierDisputeResponse(),
                ex.getSupplierDisputeAction(),
                ex.getSupplierRespondedAt(),
                ex.getDisputeEscalationLevel(),
                ex.isManagementRefundIssued(),
                ex.getManagementRefundAmount(),
                ex.getManagementRefundAt(),
                ex.getCreatedAt(),
                ex.getUpdatedAt()
        );
    }
}
