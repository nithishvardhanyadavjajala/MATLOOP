package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.DisputeExchangeDto;
import com.loopora.loopora_backend.dto.request.HandoverConfirmDto;
import com.loopora.loopora_backend.dto.request.ScheduleExchangeDto;
import com.loopora.loopora_backend.dto.response.ExchangeResponse;
import com.loopora.loopora_backend.dto.response.ExchangeVerificationResponse;
import com.loopora.loopora_backend.dto.response.HandoverProofResponse;
import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.ExchangeStatus;
import com.loopora.loopora_backend.entity.enums.NotificationType;
import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.BusinessProfileRepository;
import com.loopora.loopora_backend.repository.ExchangeRepository;
import com.loopora.loopora_backend.repository.ExchangeVerificationRepository;
import com.loopora.loopora_backend.repository.HandoverProofRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ExchangeService {

    private final ExchangeRepository exchangeRepository;
    private final HandoverProofRepository handoverProofRepository;
    private final ExchangeVerificationRepository verificationRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public ExchangeService(
            ExchangeRepository exchangeRepository,
            HandoverProofRepository handoverProofRepository,
            ExchangeVerificationRepository verificationRepository,
            BusinessProfileRepository businessProfileRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.exchangeRepository = exchangeRepository;
        this.handoverProofRepository = handoverProofRepository;
        this.verificationRepository = verificationRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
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

        exchange.setPickupSlot(dto.pickupSlot());
        exchange.setCollectionLocation(dto.collectionLocation().trim());
        exchange.setScheduleNotes(dto.scheduleNotes());
        exchange.setStatus(ExchangeStatus.SCHEDULED);
        exchange = exchangeRepository.save(exchange);

        User otherParty = isSupplier ? exchange.getBuyer() : exchange.getSupplier();
        notificationService.notifyUser(
                otherParty,
                "Collection scheduled",
                "Pickup for " + exchange.getListing().getTitle() + " is scheduled for " + dto.pickupSlot() + " at " + dto.collectionLocation(),
                NotificationType.COLLECTION_SCHEDULED,
                "EXCHANGE",
                exchange.getId()
        );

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
            } else {
                proof.setDiscrepancyDetected(true);
                exchange.setStatus(ExchangeStatus.DISPUTED);

                String msg = "Quantity mismatch on Exchange #" + exchange.getId()
                        + " (Supplier: " + exchange.getSupplierConfirmedQty()
                        + ", Buyer: " + exchange.getBuyerConfirmedQty() + "). Flagged for verifier review.";
                notificationService.notifyUser(exchange.getSupplier(), "Quantity discrepancy detected", msg, NotificationType.DISPUTE_OPENED, "EXCHANGE", exchange.getId());
                notificationService.notifyUser(exchange.getBuyer(), "Quantity discrepancy detected", msg, NotificationType.DISPUTE_OPENED, "EXCHANGE", exchange.getId());
                notificationService.notifyVerifiers("Disputed exchange requires review", msg, NotificationType.DISPUTE_OPENED, "EXCHANGE", exchange.getId());
            }
        } else {
            exchange.setStatus(isSupplier ? ExchangeStatus.SUPPLIER_HANDED_OVER : ExchangeStatus.BUYER_COLLECTED);
            User otherParty = isSupplier ? exchange.getBuyer() : exchange.getSupplier();
            notificationService.notifyUser(
                    otherParty,
                    "Partner confirmed handover",
                    actor.getName() + " confirmed " + dto.confirmedQty() + " " + exchange.getListing().getUnit() + ". Please submit your confirmation.",
                    NotificationType.HANDOVER_CONFIRMED,
                    "EXCHANGE",
                    exchange.getId()
            );
        }

        handoverProofRepository.save(proof);
        Exchange saved = exchangeRepository.save(exchange);
        saved.setHandoverProof(proof);
        return toResponse(saved);
    }

    @Transactional
    public ExchangeResponse raiseDispute(Long userId, Long exchangeId, DisputeExchangeDto dto) {
        Exchange exchange = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!exchange.getSupplier().getId().equals(userId) && !exchange.getBuyer().getId().equals(userId)) {
            throw new ForbiddenOperationException("Only exchange participants can raise a dispute");
        }
        if (exchange.getStatus() == ExchangeStatus.VERIFIED || exchange.getStatus() == ExchangeStatus.CANCELLED) {
            throw new ConflictException("Cannot dispute a finalized exchange");
        }

        exchange.setStatus(ExchangeStatus.DISPUTED);
        HandoverProof proof = handoverProofRepository.findByExchangeId(exchangeId)
                .orElseGet(() -> {
                    HandoverProof p = new HandoverProof();
                    p.setExchange(exchange);
                    return p;
                });
        proof.setDiscrepancyDetected(true);
        String detail = "DISPUTE (" + actor.getRole() + "): " + dto.reason()
                + (dto.notes() != null && !dto.notes().isBlank() ? " - " + dto.notes() : "");
        proof.setNotes(proof.getNotes() != null ? proof.getNotes() + "\n" + detail : detail);
        handoverProofRepository.save(proof);

        Exchange saved = exchangeRepository.save(exchange);
        saved.setHandoverProof(proof);

        notificationService.notifyVerifiers(
                "Exchange dispute opened",
                "Exchange #" + exchange.getId() + " disputed by " + actor.getName() + ": " + dto.reason(),
                NotificationType.DISPUTE_OPENED,
                "EXCHANGE",
                exchange.getId()
        );
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ExchangeResponse> getExchangesForUser(Long userId, UserRole role) {
        List<Exchange> exchanges = switch (role) {
            case SUPPLIER -> exchangeRepository.findBySupplierIdOrderByCreatedAtDesc(userId);
            case BUYER -> exchangeRepository.findByBuyerIdOrderByCreatedAtDesc(userId);
            case NETWORK_VERIFIER -> exchangeRepository.findAllByOrderByCreatedAtDesc();
        };
        return exchanges.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ExchangeResponse getExchangeById(Long userId, UserRole role, Long exchangeId) {
        Exchange exchange = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        boolean allowed = role == UserRole.NETWORK_VERIFIER
                || exchange.getSupplier().getId().equals(userId)
                || exchange.getBuyer().getId().equals(userId);
        if (!allowed) {
            throw new ForbiddenOperationException("You do not have access to this exchange");
        }
        return toResponse(exchange);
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
                ex.getCompletedAt(),
                proofDto,
                verifications,
                ex.getCreatedAt(),
                ex.getUpdatedAt()
        );
    }
}
