package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.CreateDirectExchangeDto;
import com.loopora.loopora_backend.dto.request.DirectExchangeActionDto;
import com.loopora.loopora_backend.dto.request.VerifyExchangeDto;
import com.loopora.loopora_backend.dto.response.DirectExchangeResponse;
import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.BusinessProfileRepository;
import com.loopora.loopora_backend.repository.DirectExchangeRepository;
import com.loopora.loopora_backend.repository.MaterialRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class DirectExchangeService {

    private final DirectExchangeRepository directExchangeRepository;
    private final MaterialRepository materialRepository;
    private final UserRepository userRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final NotificationService notificationService;
    private final ApplicationEventPublisher eventPublisher;
    private final OrganizationAccessHelper orgHelper;
    private final AuditLogService auditLogService;

    public DirectExchangeService(
            DirectExchangeRepository directExchangeRepository,
            MaterialRepository materialRepository,
            UserRepository userRepository,
            BusinessProfileRepository businessProfileRepository,
            NotificationService notificationService,
            ApplicationEventPublisher eventPublisher,
            OrganizationAccessHelper orgHelper,
            AuditLogService auditLogService) {
        this.directExchangeRepository = directExchangeRepository;
        this.materialRepository = materialRepository;
        this.userRepository = userRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
        this.orgHelper = orgHelper;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public DirectExchangeResponse proposeDirectExchange(Long userId, CreateDirectExchangeDto dto) {
        User initiator = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (initiator.getRole() == UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Network verifiers cannot initiate direct material exchanges");
        }
        if (dto.offeredMaterialId().equals(dto.requestedMaterialId())) {
            throw new BusinessValidationException("Offered and requested materials must be distinct listings");
        }

        Material offered = materialRepository.findById(dto.offeredMaterialId())
                .orElseThrow(() -> new ResourceNotFoundException("Offered material listing not found"));
        Material requested = materialRepository.findById(dto.requestedMaterialId())
                .orElseThrow(() -> new ResourceNotFoundException("Requested material listing not found"));

        if (!offered.getSupplier().getId().equals(userId)) {
            throw new ForbiddenOperationException("You can only offer materials belonging to your account");
        }
        orgHelper.assertVerifiedAndDistinctOrganization(
                initiator,
                requested.getSupplier(),
                "Organizations cannot propose a direct exchange with their own organization's listing"
        );

        validateListingAvailable(offered, dto.offeredQty(), "offered");
        validateListingAvailable(requested, dto.requestedQty(), "requested");

        DirectExchange de = new DirectExchange();
        de.setInitiator(initiator);
        de.setReceiver(requested.getSupplier());
        de.setOfferedMaterial(offered);
        de.setOfferedQty(dto.offeredQty());
        de.setRequestedMaterial(requested);
        de.setRequestedQty(dto.requestedQty());
        de.setMonetaryDifference(dto.monetaryDifference());
        de.setCurrency(dto.currency() != null && !dto.currency().isBlank() ? dto.currency().trim().toUpperCase(Locale.ROOT) : "INR");
        de.setTerms(dto.terms().trim());
        de.setCollectionArrangement(dto.collectionArrangement());
        de.setStatus(DirectExchangeStatus.PROPOSED);
        de.setLastTurnUserId(requested.getSupplier().getId());

        DirectExchangeNegotiation entry = new DirectExchangeNegotiation();
        entry.setDirectExchange(de);
        entry.setSender(initiator);
        entry.setActionType("PROPOSE");
        entry.setOfferedQty(dto.offeredQty());
        entry.setRequestedQty(dto.requestedQty());
        entry.setMonetaryDifference(dto.monetaryDifference());
        entry.setTerms(de.getTerms());
        entry.setCollectionArrangement(de.getCollectionArrangement());
        entry.setMessage(dto.message() != null && !dto.message().isBlank() ? dto.message() : "Direct barter exchange proposal submitted");
        de.getNegotiations().add(entry);

        de = directExchangeRepository.save(de);

        notificationService.notifyUser(
                de.getReceiver(),
                "Direct material exchange proposed",
                initiator.getName() + " offered " + dto.offeredQty() + " " + offered.getUnit() + " of " + offered.getTitle()
                        + " for " + dto.requestedQty() + " " + requested.getUnit() + " of " + requested.getTitle(),
                NotificationType.REQUEST_RECEIVED,
                "DIRECT_EXCHANGE",
                de.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "EXCHANGE_PROPOSAL",
                de.getReceiver().getEmail(),
                de.getReceiver().getName(),
                de.getReceiver().getPreferredLanguage(),
                "DIRECT_PROP_" + de.getId(),
                "Direct Exchange Proposal #" + de.getId(),
                "Hello " + de.getReceiver().getName() + ",\n\n"
                        + initiator.getName() + " proposed swapping "
                        + dto.offeredQty() + " " + offered.getUnit() + " (" + offered.getTitle() + ") for "
                        + dto.requestedQty() + " " + requested.getUnit() + " (" + requested.getTitle() + ").",
                Map.of("directExchangeId", String.valueOf(de.getId()))
        ));

        return toResponse(de);
    }

    @Transactional
    public DirectExchangeResponse handleAction(Long userId, Long id, DirectExchangeActionDto dto) {
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        DirectExchange de = directExchangeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Direct exchange not found"));

        boolean isInitiator = de.getInitiator().getId().equals(userId);
        boolean isReceiver = de.getReceiver().getId().equals(userId);
        if (!isInitiator && !isReceiver) {
            throw new ForbiddenOperationException("Only exchange organizations can act on a direct exchange");
        }

        String action = dto.action().trim().toUpperCase(Locale.ROOT);
        switch (action) {
            case "COUNTER" -> processCounter(de, actor, dto);
            case "ACCEPT" -> processAcceptAndReserve(de, actor, dto.message());
            case "SCHEDULE" -> processSchedule(de, actor, dto);
            case "IN_PROGRESS" -> processTransitStage(de, actor, DirectExchangeStatus.IN_PROGRESS, dto.message());
            case "HANDOVER_PENDING" -> processTransitStage(de, actor, DirectExchangeStatus.HANDOVER_PENDING, dto.message());
            case "CONFIRM_HANDOVER" -> processConfirmHandover(de, actor, isInitiator, dto.message());
            case "REJECT" -> processRejectOrCancel(de, actor, DirectExchangeStatus.REJECTED, dto.message());
            case "CANCEL" -> processRejectOrCancel(de, actor, DirectExchangeStatus.CANCELLED, dto.message());
            case "DISPUTE" -> processDispute(de, actor, dto.message());
            default -> throw new BusinessValidationException("Unsupported direct exchange action: " + dto.action());
        }

        de = directExchangeRepository.save(de);
        return toResponse(de);
    }

    private void processCounter(DirectExchange de, User actor, DirectExchangeActionDto dto) {
        if (de.getStatus() != DirectExchangeStatus.PROPOSED && de.getStatus() != DirectExchangeStatus.NEGOTIATING) {
            throw new ConflictException("Counter-offers are only permitted during PROPOSED or NEGOTIATING stage");
        }
        if (de.getLastTurnUserId() != null && !de.getLastTurnUserId().equals(actor.getId())) {
            throw new ForbiddenOperationException("Waiting for the partner organization to respond");
        }

        BigDecimal nextOffered = dto.offeredQty() != null ? dto.offeredQty() : de.getOfferedQty();
        BigDecimal nextRequested = dto.requestedQty() != null ? dto.requestedQty() : de.getRequestedQty();
        validateListingAvailable(de.getOfferedMaterial(), nextOffered, "offered");
        validateListingAvailable(de.getRequestedMaterial(), nextRequested, "requested");

        de.setOfferedQty(nextOffered);
        de.setRequestedQty(nextRequested);
        if (dto.monetaryDifference() != null) {
            de.setMonetaryDifference(dto.monetaryDifference());
        }
        if (dto.terms() != null && !dto.terms().isBlank()) {
            de.setTerms(dto.terms().trim());
        }
        if (dto.collectionArrangement() != null && !dto.collectionArrangement().isBlank()) {
            de.setCollectionArrangement(dto.collectionArrangement().trim());
        }
        de.setStatus(DirectExchangeStatus.NEGOTIATING);
        User partner = de.getInitiator().getId().equals(actor.getId()) ? de.getReceiver() : de.getInitiator();
        de.setLastTurnUserId(partner.getId());

        appendNegotiation(de, actor, "COUNTER", nextOffered, nextRequested, de.getMonetaryDifference(),
                de.getTerms(), de.getCollectionArrangement(),
                dto.message() != null ? dto.message() : "Counter-offer terms updated");

        notificationService.notifyUser(
                partner,
                "Direct exchange counter-offer",
                actor.getName() + " updated direct exchange #" + de.getId() + " terms",
                NotificationType.NEGOTIATION,
                "DIRECT_EXCHANGE",
                de.getId(),
                "/direct-exchanges",
                null
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "COUNTER_OFFER",
                partner.getEmail(),
                partner.getName(),
                partner.getPreferredLanguage(),
                "DIRECT_COUNTER_" + de.getId() + "_" + de.getNegotiations().size(),
                "Direct Exchange #" + de.getId() + " Counter-Offer",
                "Hello " + partner.getName() + ",\n\n" + actor.getName() + " proposed updated terms for Direct Exchange #" + de.getId() + ".",
                Map.of(
                        "directExchangeId", String.valueOf(de.getId()),
                        "materialTitle", de.getOfferedMaterial().getTitle() + " <-> " + de.getRequestedMaterial().getTitle(),
                        "status", "NEGOTIATING"
                )
        ));
    }

    private void processAcceptAndReserve(DirectExchange de, User actor, String message) {
        if (de.getStatus() != DirectExchangeStatus.PROPOSED && de.getStatus() != DirectExchangeStatus.NEGOTIATING) {
            throw new ConflictException("Direct exchange is already past negotiation stage (" + de.getStatus() + ")");
        }
        if (de.getLastTurnUserId() != null && !de.getLastTurnUserId().equals(actor.getId())) {
            throw new ForbiddenOperationException("Only the responding organization can accept the current proposal");
        }

        // Acquire pessimistic write locks in deterministic ascending ID order to avoid deadlocks
        Long idA = de.getOfferedMaterial().getId();
        Long idB = de.getRequestedMaterial().getId();
        Material first = materialRepository.findByIdForUpdate(Math.min(idA, idB))
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
        Material second = materialRepository.findByIdForUpdate(Math.max(idA, idB))
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));

        Material offered = first.getId().equals(idA) ? first : second;
        Material requested = first.getId().equals(idB) ? first : second;

        validateListingAvailable(offered, de.getOfferedQty(), "offered");
        validateListingAvailable(requested, de.getRequestedQty(), "requested");

        reserveQuantity(offered, de.getOfferedQty());
        reserveQuantity(requested, de.getRequestedQty());
        materialRepository.save(offered);
        materialRepository.save(requested);

        de.setInventoryReserved(true);
        de.setStatus(DirectExchangeStatus.RESERVED);
        de.setLastTurnUserId(null);

        appendNegotiation(de, actor, "ACCEPT_AND_RESERVE", de.getOfferedQty(), de.getRequestedQty(),
                de.getMonetaryDifference(), de.getTerms(), de.getCollectionArrangement(),
                message != null ? message : "Both inventory allocations locked (ACCEPTED -> RESERVED)");

        User partner = de.getInitiator().getId().equals(actor.getId()) ? de.getReceiver() : de.getInitiator();
        notificationService.notifyUser(
                partner,
                "Direct exchange accepted & reserved",
                "Direct Exchange #" + de.getId() + " accepted by " + actor.getName() + ". Both lots are now reserved.",
                NotificationType.EXCHANGE_RESERVED,
                "DIRECT_EXCHANGE",
                de.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "EXCHANGE_ACCEPTANCE",
                partner.getEmail(),
                partner.getName(),
                partner.getPreferredLanguage(),
                "DIRECT_ACC_" + de.getId(),
                "Direct Exchange #" + de.getId() + " Accepted",
                "Hello " + partner.getName() + ",\n\n"
                        + "Direct Exchange #" + de.getId() + " has been accepted and quantities on both sides are now reserved.",
                Map.of("directExchangeId", String.valueOf(de.getId()))
        ));
    }

    private void processSchedule(DirectExchange de, User actor, DirectExchangeActionDto dto) {
        if (de.getStatus() != DirectExchangeStatus.ACCEPTED
                && de.getStatus() != DirectExchangeStatus.RESERVED
                && de.getStatus() != DirectExchangeStatus.SCHEDULED) {
            throw new ConflictException("Direct exchange must be RESERVED before scheduling");
        }
        if (dto.pickupSlot() == null) {
            throw new BusinessValidationException("Pickup / exchange timestamp is required to schedule");
        }
        de.setPickupSlot(dto.pickupSlot());
        if (dto.collectionArrangement() != null && !dto.collectionArrangement().isBlank()) {
            de.setCollectionArrangement(dto.collectionArrangement().trim());
        }
        de.setStatus(DirectExchangeStatus.SCHEDULED);
        appendNegotiation(de, actor, "SCHEDULE", de.getOfferedQty(), de.getRequestedQty(),
                de.getMonetaryDifference(), de.getTerms(), de.getCollectionArrangement(),
                dto.message() != null ? dto.message() : "Collection scheduled for " + dto.pickupSlot());

        User partner = de.getInitiator().getId().equals(actor.getId()) ? de.getReceiver() : de.getInitiator();
        notificationService.notifyUser(
                partner,
                "Direct exchange scheduled",
                "Direct Exchange #" + de.getId() + " scheduled for " + dto.pickupSlot(),
                NotificationType.EXCHANGE,
                "DIRECT_EXCHANGE",
                de.getId(),
                "/direct-exchanges",
                null
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "COLLECTION_SCHEDULED",
                partner.getEmail(),
                partner.getName(),
                partner.getPreferredLanguage(),
                "DIRECT_SCHED_" + de.getId() + "_" + System.nanoTime(),
                "Direct Exchange #" + de.getId() + " Scheduled",
                "Hello " + partner.getName() + ",\n\nDirect Exchange #" + de.getId() + " is scheduled for " + dto.pickupSlot() + ".",
                Map.of("directExchangeId", String.valueOf(de.getId()), "schedule", dto.pickupSlot().toString(), "status", "SCHEDULED")
        ));
    }

    private void processTransitStage(DirectExchange de, User actor, DirectExchangeStatus target, String message) {
        if (target == DirectExchangeStatus.IN_PROGRESS && de.getStatus() != DirectExchangeStatus.SCHEDULED) {
            throw new ConflictException("Direct exchange must be SCHEDULED before moving to IN_PROGRESS");
        }
        if (target == DirectExchangeStatus.HANDOVER_PENDING
                && de.getStatus() != DirectExchangeStatus.IN_PROGRESS
                && de.getStatus() != DirectExchangeStatus.SCHEDULED) {
            throw new ConflictException("Invalid status transition to HANDOVER_PENDING from " + de.getStatus());
        }
        de.setStatus(target);
        appendNegotiation(de, actor, target.name(), de.getOfferedQty(), de.getRequestedQty(),
                de.getMonetaryDifference(), de.getTerms(), de.getCollectionArrangement(),
                message != null ? message : "Status updated to " + target);

        User partner = de.getInitiator().getId().equals(actor.getId()) ? de.getReceiver() : de.getInitiator();
        notificationService.notifyUser(
                partner,
                "Direct exchange status updated: " + target,
                "Direct Exchange #" + de.getId() + " moved to " + target,
                NotificationType.DELIVERY,
                "DIRECT_EXCHANGE",
                de.getId(),
                "/direct-exchanges",
                null
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "SHIPMENT_UPDATE",
                partner.getEmail(),
                partner.getName(),
                partner.getPreferredLanguage(),
                "DIRECT_STAGE_" + de.getId() + "_" + target.name() + "_" + System.nanoTime(),
                "Direct Exchange #" + de.getId() + " Update (" + target + ")",
                "Hello " + partner.getName() + ",\n\nDirect Exchange #" + de.getId() + " status moved to " + target + ".",
                Map.of("directExchangeId", String.valueOf(de.getId()), "status", target.name())
        ));
    }

    private void processConfirmHandover(DirectExchange de, User actor, boolean isInitiator, String message) {
        if (de.getStatus() != DirectExchangeStatus.SCHEDULED
                && de.getStatus() != DirectExchangeStatus.IN_PROGRESS
                && de.getStatus() != DirectExchangeStatus.HANDOVER_PENDING) {
            throw new ConflictException("Handover can only be confirmed after reserving/scheduling (current: " + de.getStatus() + ")");
        }
        if (isInitiator) {
            de.setInitiatorConfirmed(true);
        } else {
            de.setReceiverConfirmed(true);
        }
        if (de.isInitiatorConfirmed() && de.isReceiverConfirmed()) {
            de.setStatus(DirectExchangeStatus.COMPLETED);
            for (User u : List.of(de.getInitiator(), de.getReceiver())) {
                notificationService.notifyUser(
                        u,
                        "Direct exchange handover completed",
                        "Both organizations confirmed Direct Exchange #" + de.getId() + ". Ready for verifier audit.",
                        NotificationType.EXCHANGE,
                        "DIRECT_EXCHANGE",
                        de.getId(),
                        "/direct-exchanges",
                        "DX_DONE_" + de.getId() + "_" + u.getId()
                );
                eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                        "HANDOVER_COMPLETED",
                        u.getEmail(),
                        u.getName(),
                        u.getPreferredLanguage(),
                        "DX_DONE_MAIL_" + de.getId() + "_" + u.getId(),
                        "Direct Exchange #" + de.getId() + " Completed",
                        "Both organizations confirmed Direct Exchange #" + de.getId() + ".",
                        Map.of("directExchangeId", String.valueOf(de.getId()), "status", "COMPLETED")
                ));
            }
            notificationService.notifyVerifiers(
                    "Direct exchange ready for verification",
                    "Direct Exchange #" + de.getId() + " handover is completed and awaiting verification.",
                    NotificationType.VERIFICATION,
                    "DIRECT_EXCHANGE",
                    de.getId()
            );
            auditLogService.record(actor, "DIRECT_EXCHANGE_COMPLETED", "DIRECT_EXCHANGE", de.getId(),
                    "DX-" + de.getId(), "HANDOVER_PENDING", "COMPLETED", message);
        } else {
            de.setStatus(DirectExchangeStatus.HANDOVER_PENDING);
            User partner = isInitiator ? de.getReceiver() : de.getInitiator();
            notificationService.notifyUser(
                    partner,
                    "Partner confirmed direct exchange handover",
                    actor.getName() + " confirmed handover for Direct Exchange #" + de.getId() + ". Please confirm your side.",
                    NotificationType.EXCHANGE,
                    "DIRECT_EXCHANGE",
                    de.getId(),
                    "/direct-exchanges",
                    "DX_PARTIAL_" + de.getId() + "_" + partner.getId()
            );
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    "HANDOVER_REMINDER",
                    partner.getEmail(),
                    partner.getName(),
                    partner.getPreferredLanguage(),
                    "DX_PARTIAL_MAIL_" + de.getId() + "_" + partner.getId(),
                    "Action Required: Confirm Direct Exchange #" + de.getId(),
                    actor.getName() + " confirmed handover for Direct Exchange #" + de.getId() + ". Sign in to confirm receipt.",
                    Map.of("directExchangeId", String.valueOf(de.getId()), "status", "HANDOVER_PENDING")
            ));
        }
        appendNegotiation(de, actor, "CONFIRM_HANDOVER", de.getOfferedQty(), de.getRequestedQty(),
                de.getMonetaryDifference(), de.getTerms(), de.getCollectionArrangement(),
                message != null ? message : actor.getName() + " confirmed exchange handover");
    }

    private void processRejectOrCancel(DirectExchange de, User actor, DirectExchangeStatus target, String message) {
        if (de.getStatus() == DirectExchangeStatus.COMPLETED
                || de.getStatus() == DirectExchangeStatus.VERIFIED
                || de.getStatus() == DirectExchangeStatus.REJECTED
                || de.getStatus() == DirectExchangeStatus.CANCELLED) {
            throw new ConflictException("Direct exchange is already finalized (" + de.getStatus() + ")");
        }
        if (target == DirectExchangeStatus.REJECTED && de.getStatus() != DirectExchangeStatus.PROPOSED && de.getStatus() != DirectExchangeStatus.NEGOTIATING) {
            throw new ConflictException("Use CANCEL once an exchange is accepted/reserved");
        }
        String prev = de.getStatus().name();
        if (de.isInventoryReserved()) {
            Long idA = de.getOfferedMaterial().getId();
            Long idB = de.getRequestedMaterial().getId();
            Material first = materialRepository.findByIdForUpdate(Math.min(idA, idB))
                    .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
            Material second = materialRepository.findByIdForUpdate(Math.max(idA, idB))
                    .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
            Material offered = first.getId().equals(idA) ? first : second;
            Material requested = first.getId().equals(idB) ? first : second;
            releaseQuantity(offered, de.getOfferedQty());
            releaseQuantity(requested, de.getRequestedQty());
            materialRepository.save(offered);
            materialRepository.save(requested);
            de.setInventoryReserved(false);
        }
        de.setStatus(target);
        de.setLastTurnUserId(null);
        appendNegotiation(de, actor, target.name(), de.getOfferedQty(), de.getRequestedQty(),
                de.getMonetaryDifference(), de.getTerms(), de.getCollectionArrangement(),
                message != null ? message : "Direct exchange " + target.name().toLowerCase(Locale.ROOT));

        User partner = de.getInitiator().getId().equals(actor.getId()) ? de.getReceiver() : de.getInitiator();
        notificationService.notifyUser(
                partner,
                "Direct exchange " + target.name().toLowerCase(Locale.ROOT),
                actor.getName() + " marked Direct Exchange #" + de.getId() + " as " + target,
                NotificationType.EXCHANGE,
                "DIRECT_EXCHANGE",
                de.getId(),
                "/direct-exchanges",
                "DX_" + target.name() + "_" + de.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "EXCHANGE_CANCELLED",
                partner.getEmail(),
                partner.getName(),
                partner.getPreferredLanguage(),
                "DX_CANCEL_MAIL_" + de.getId() + "_" + target.name(),
                "Direct Exchange #" + de.getId() + " " + target.name(),
                actor.getName() + " marked Direct Exchange #" + de.getId() + " as " + target + ".",
                Map.of("directExchangeId", String.valueOf(de.getId()), "status", target.name())
        ));
        auditLogService.record(actor, "DIRECT_EXCHANGE_" + target.name(), "DIRECT_EXCHANGE", de.getId(),
                "DX-" + de.getId(), prev, target.name(), message);
    }

    private void processDispute(DirectExchange de, User actor, String message) {
        if (de.getStatus() == DirectExchangeStatus.REJECTED || de.getStatus() == DirectExchangeStatus.CANCELLED) {
            throw new ConflictException("Finalized exchange cannot be disputed");
        }
        String prev = de.getStatus().name();
        de.setStatus(DirectExchangeStatus.DISPUTED);
        String note = (message != null && !message.isBlank()) ? message.trim() : "Dispute opened by " + actor.getName();
        de.setDisputeNotes(note);
        appendNegotiation(de, actor, "DISPUTE", de.getOfferedQty(), de.getRequestedQty(),
                de.getMonetaryDifference(), de.getTerms(), de.getCollectionArrangement(), note);

        User partner = de.getInitiator().getId().equals(actor.getId()) ? de.getReceiver() : de.getInitiator();
        notificationService.notifyUser(
                partner,
                "Direct exchange disputed",
                "Direct Exchange #" + de.getId() + " was disputed by " + actor.getName() + ": " + note,
                NotificationType.DISPUTE,
                "DIRECT_EXCHANGE",
                de.getId(),
                "/direct-exchanges",
                "DX_DISPUTE_PARTNER_" + de.getId()
        );
        notificationService.notifyVerifiers(
                "Direct exchange disputed",
                "Direct Exchange #" + de.getId() + " disputed: " + note,
                NotificationType.DISPUTE,
                "DIRECT_EXCHANGE",
                de.getId()
        );
        for (User recipient : List.of(partner, de.getInitiator().equals(partner) ? de.getReceiver() : de.getInitiator())) {
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    "EXCHANGE_DISPUTE",
                    recipient.getEmail(),
                    recipient.getName(),
                    recipient.getPreferredLanguage(),
                    "DX_DISPUTE_MAIL_" + de.getId() + "_" + recipient.getId(),
                    "Dispute Raised: Direct Exchange #" + de.getId(),
                    "Direct Exchange #" + de.getId() + " has been flagged as DISPUTED: " + note,
                    Map.of("directExchangeId", String.valueOf(de.getId()), "status", "DISPUTED")
            ));
        }
        auditLogService.record(actor, "DIRECT_EXCHANGE_DISPUTED", "DIRECT_EXCHANGE", de.getId(),
                "DX-" + de.getId(), prev, "DISPUTED", note);
    }

    @Transactional
    public DirectExchangeResponse verifyDirectExchange(Long verifierId, Long id, VerifyExchangeDto dto) {
        User verifier = userRepository.findById(verifierId)
                .orElseThrow(() -> new ResourceNotFoundException("Verifier not found"));
        if (verifier.getRole() != UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Only network verifiers can verify direct exchanges");
        }
        DirectExchange de = directExchangeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Direct exchange not found"));
        if (de.getStatus() != DirectExchangeStatus.COMPLETED && de.getStatus() != DirectExchangeStatus.DISPUTED) {
            throw new ConflictException("Only COMPLETED or DISPUTED direct exchanges can be verified");
        }

        String prev = de.getStatus().name();
        if (dto.decision() == VerificationDecision.REJECTED) {
            if (de.isInventoryReserved()) {
                Long idA = de.getOfferedMaterial().getId();
                Long idB = de.getRequestedMaterial().getId();
                Material first = materialRepository.findByIdForUpdate(Math.min(idA, idB))
                        .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
                Material second = materialRepository.findByIdForUpdate(Math.max(idA, idB))
                        .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
                Material offered = first.getId().equals(idA) ? first : second;
                Material requested = first.getId().equals(idB) ? first : second;
                releaseQuantity(offered, de.getOfferedQty());
                releaseQuantity(requested, de.getRequestedQty());
                materialRepository.save(offered);
                materialRepository.save(requested);
                de.setInventoryReserved(false);
            }
            de.setStatus(DirectExchangeStatus.CANCELLED);
        } else {
            de.setStatus(DirectExchangeStatus.VERIFIED);
        }

        appendNegotiation(de, verifier, "VERIFIER_" + dto.decision().name(), de.getOfferedQty(), de.getRequestedQty(),
                de.getMonetaryDifference(), de.getTerms(), de.getCollectionArrangement(),
                dto.notes() != null ? dto.notes() : "Verified by " + verifier.getName());
        de = directExchangeRepository.save(de);

        for (User party : List.of(de.getInitiator(), de.getReceiver())) {
            notificationService.notifyUser(
                    party,
                    "Direct exchange verification update",
                    "Direct Exchange #" + de.getId() + " marked " + de.getStatus(),
                    NotificationType.VERIFICATION,
                    "DIRECT_EXCHANGE",
                    de.getId(),
                    "/direct-exchanges",
                    "DX_VERIF_" + de.getId() + "_" + party.getId()
            );
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    de.getStatus() == DirectExchangeStatus.VERIFIED ? "EXCHANGE_VERIFIED" : "EXCHANGE_CANCELLED",
                    party.getEmail(),
                    party.getName(),
                    party.getPreferredLanguage(),
                    "DX_VERIF_MAIL_" + de.getId() + "_" + party.getId(),
                    "Direct Exchange #" + de.getId() + " " + de.getStatus(),
                    "Network Verifier marked Direct Exchange #" + de.getId() + " as " + de.getStatus() + ".",
                    Map.of("directExchangeId", String.valueOf(de.getId()), "status", de.getStatus().name())
            ));
        }
        auditLogService.record(verifier, "DIRECT_EXCHANGE_" + dto.decision().name(), "DIRECT_EXCHANGE", de.getId(),
                "DX-" + de.getId(), prev, de.getStatus().name(), dto.notes());
        return toResponse(de);
    }

    private void validateListingAvailable(Material m, BigDecimal neededQty, String label) {
        if (m.getStatus() != MaterialStatus.ACTIVE && m.getStatus() != MaterialStatus.PARTIALLY_RESERVED) {
            throw new ConflictException("The " + label + " listing is not open (status: " + m.getStatus() + ")");
        }
        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
        if (m.getAvailabilityEnd() != null && todayUtc.isAfter(m.getAvailabilityEnd())) {
            throw new ConflictException("The " + label + " listing expired on " + m.getAvailabilityEnd());
        }
        if (neededQty.compareTo(m.getAvailableQuantity()) > 0) {
            throw new ConflictException("Insufficient " + label + " quantity on listing #" + m.getId()
                    + " (requested " + neededQty + ", available " + m.getAvailableQuantity() + ")");
        }
    }

    private void reserveQuantity(Material m, BigDecimal qty) {
        m.setAvailableQuantity(m.getAvailableQuantity().subtract(qty));
        m.setReservedQuantity(m.getReservedQuantity().add(qty));
        m.setStatus(m.getAvailableQuantity().compareTo(BigDecimal.ZERO) == 0
                ? MaterialStatus.EXHAUSTED
                : MaterialStatus.PARTIALLY_RESERVED);
    }

    private void releaseQuantity(Material m, BigDecimal qty) {
        m.setAvailableQuantity(m.getAvailableQuantity().add(qty));
        m.setReservedQuantity(m.getReservedQuantity().subtract(qty).max(BigDecimal.ZERO));
        if (m.getStatus() == MaterialStatus.EXHAUSTED || m.getStatus() == MaterialStatus.PARTIALLY_RESERVED) {
            m.setStatus(m.getReservedQuantity().compareTo(BigDecimal.ZERO) > 0
                    ? MaterialStatus.PARTIALLY_RESERVED
                    : MaterialStatus.ACTIVE);
        }
    }

    private void appendNegotiation(
            DirectExchange de, User sender, String actionType,
            BigDecimal offeredQty, BigDecimal requestedQty, BigDecimal diff,
            String terms, String arrangement, String message) {
        DirectExchangeNegotiation entry = new DirectExchangeNegotiation();
        entry.setDirectExchange(de);
        entry.setSender(sender);
        entry.setActionType(actionType);
        entry.setOfferedQty(offeredQty);
        entry.setRequestedQty(requestedQty);
        entry.setMonetaryDifference(diff);
        entry.setTerms(terms);
        entry.setCollectionArrangement(arrangement);
        entry.setMessage(message);
        de.getNegotiations().add(entry);
    }

    @Transactional(readOnly = true)
    public List<DirectExchangeResponse> listForUser(Long userId, UserRole role) {
        List<DirectExchange> items = role == UserRole.NETWORK_VERIFIER
                ? directExchangeRepository.findByStatusInOrderByCreatedAtDesc(
                        List.of(DirectExchangeStatus.DISPUTED, DirectExchangeStatus.COMPLETED))
                : directExchangeRepository.findByInitiatorIdOrReceiverIdOrderByCreatedAtDesc(userId, userId);
        return items.stream().map(this::toResponse).toList();
    }

    private DirectExchangeResponse toResponse(DirectExchange de) {
        String initOrg = businessProfileRepository.findByUserId(de.getInitiator().getId())
                .map(BusinessProfile::getOrganizationName).orElse(de.getInitiator().getName());
        String recvOrg = businessProfileRepository.findByUserId(de.getReceiver().getId())
                .map(BusinessProfile::getOrganizationName).orElse(de.getReceiver().getName());

        List<DirectExchangeResponse.NegotiationEntry> entries = de.getNegotiations().stream()
                .map(n -> new DirectExchangeResponse.NegotiationEntry(
                        n.getId(), n.getSender().getId(), n.getSender().getName(), n.getActionType(),
                        n.getOfferedQty(), n.getRequestedQty(), n.getMonetaryDifference(),
                        n.getTerms(), n.getCollectionArrangement(), n.getMessage(), n.getCreatedAt()))
                .toList();

        return new DirectExchangeResponse(
                de.getId(),
                de.getInitiator().getId(),
                de.getInitiator().getName(),
                initOrg,
                de.getReceiver().getId(),
                de.getReceiver().getName(),
                recvOrg,
                de.getOfferedMaterial().getId(),
                de.getOfferedMaterial().getTitle(),
                de.getOfferedQty(),
                de.getOfferedMaterial().getUnit(),
                de.getRequestedMaterial().getId(),
                de.getRequestedMaterial().getTitle(),
                de.getRequestedQty(),
                de.getRequestedMaterial().getUnit(),
                de.getMonetaryDifference(),
                de.getCurrency(),
                de.getTerms(),
                de.getCollectionArrangement(),
                de.getPickupSlot(),
                de.getStatus(),
                de.getLastTurnUserId(),
                de.isInitiatorConfirmed(),
                de.isReceiverConfirmed(),
                de.getDisputeNotes(),
                entries,
                de.getCreatedAt(),
                de.getUpdatedAt()
        );
    }
}
