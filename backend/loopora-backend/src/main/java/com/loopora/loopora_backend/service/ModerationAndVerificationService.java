package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.FlagListingDto;
import com.loopora.loopora_backend.dto.request.ReviewFlagDto;
import com.loopora.loopora_backend.dto.request.VerifyExchangeDto;
import com.loopora.loopora_backend.dto.response.ExchangeResponse;
import com.loopora.loopora_backend.dto.response.ExchangeVerificationResponse;
import com.loopora.loopora_backend.dto.response.ListingFlagResponse;
import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class ModerationAndVerificationService {

    private final ListingFlagRepository flagRepository;
    private final MaterialRepository materialRepository;
    private final UserRepository userRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final ExchangeRepository exchangeRepository;
    private final ExchangeVerificationRepository verificationRepository;
    private final ExchangeService exchangeService;
    private final NotificationService notificationService;
    private final DeliveryService deliveryService;
    private final ApplicationEventPublisher eventPublisher;
    private final OrganizationAccessHelper orgHelper;
    private final AuditLogService auditLogService;

    public ModerationAndVerificationService(
            ListingFlagRepository flagRepository,
            MaterialRepository materialRepository,
            UserRepository userRepository,
            BusinessProfileRepository businessProfileRepository,
            ExchangeRepository exchangeRepository,
            ExchangeVerificationRepository verificationRepository,
            ExchangeService exchangeService,
            NotificationService notificationService,
            DeliveryService deliveryService,
            ApplicationEventPublisher eventPublisher,
            OrganizationAccessHelper orgHelper,
            AuditLogService auditLogService) {
        this.flagRepository = flagRepository;
        this.materialRepository = materialRepository;
        this.userRepository = userRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.exchangeRepository = exchangeRepository;
        this.verificationRepository = verificationRepository;
        this.exchangeService = exchangeService;
        this.notificationService = notificationService;
        this.deliveryService = deliveryService;
        this.eventPublisher = eventPublisher;
        this.orgHelper = orgHelper;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ListingFlagResponse flagListing(Long reporterId, Long listingId, FlagListingDto dto) {
        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Material listing = materialRepository.findByIdForUpdate(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));

        if (orgHelper.isSameOrganization(reporter, listing.getSupplier())) {
            throw new ForbiddenOperationException("Organizations cannot flag their own listings");
        }
        boolean duplicateOpen = flagRepository.findByListingIdOrderByCreatedAtDesc(listingId).stream()
                .anyMatch(f -> f.getReporter().getId().equals(reporterId)
                        && (f.getStatus() == FlagStatus.OPEN || f.getStatus() == FlagStatus.UNDER_REVIEW));
        if (duplicateOpen) {
            throw new ConflictException("You have already submitted an active flag for this listing");
        }

        String prevStatus = listing.getStatus().name();
        ListingFlag flag = new ListingFlag();
        flag.setListing(listing);
        flag.setReporter(reporter);
        flag.setReason(dto.reason());
        flag.setDescription(dto.description());
        flag.setStatus(FlagStatus.OPEN);
        flag = flagRepository.save(flag);

        listing.setStatus(MaterialStatus.FLAGGED);
        materialRepository.save(listing);

        notificationService.notifyUser(
                listing.getSupplier(),
                "Listing flagged for review",
                "Your listing \"" + listing.getTitle() + "\" was flagged (" + dto.reason() + ") and is under verifier review.",
                NotificationType.FLAG_CREATED,
                "LISTING",
                listing.getId(),
                "/verifier/workspace",
                "FLAG_SUP_" + flag.getId()
        );
        notificationService.notifyVerifiers(
                "New listing flag submitted",
                "Listing \"" + listing.getTitle() + "\" was flagged for " + dto.reason(),
                NotificationType.FLAG_CREATED,
                "FLAG",
                flag.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "LISTING_FLAGGED",
                listing.getSupplier().getEmail(),
                listing.getSupplier().getName(),
                listing.getSupplier().getPreferredLanguage(),
                "FLAG_SUP_MAIL_" + flag.getId(),
                "Listing Flagged for Review: " + listing.getTitle(),
                "Your listing \"" + listing.getTitle() + "\" was flagged for " + dto.reason() + " and is awaiting verifier moderation.",
                java.util.Map.of("listingId", String.valueOf(listing.getId()), "materialTitle", listing.getTitle(), "status", "FLAGGED")
        ));
        for (User v : userRepository.findByRole(UserRole.NETWORK_VERIFIER)) {
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    "LISTING_FLAGGED",
                    v.getEmail(),
                    v.getName(),
                    v.getPreferredLanguage(),
                    "FLAG_VER_MAIL_" + flag.getId() + "_" + v.getId(),
                    "Moderation Needed: Listing #" + listing.getId() + " Flagged",
                    "Listing \"" + listing.getTitle() + "\" was flagged (" + dto.reason() + "). Inspect in Verifier Workspace.",
                    java.util.Map.of("listingId", String.valueOf(listing.getId()), "materialTitle", listing.getTitle(), "status", "OPEN")
            ));
        }
        auditLogService.record(reporter, "LISTING_FLAGGED", "LISTING", listing.getId(),
                "MAT-" + listing.getId(), prevStatus, "FLAGGED", dto.reason() + ": " + dto.description());

        return toFlagResponse(flag);
    }

    @Transactional(readOnly = true)
    public List<ListingFlagResponse> getFlags(Long userId, UserRole role, FlagStatus status) {
        List<ListingFlag> flags;
        if (role == UserRole.NETWORK_VERIFIER) {
            flags = status != null
                    ? flagRepository.findByStatusOrderByCreatedAtDesc(status)
                    : flagRepository.findAllByOrderByCreatedAtDesc();
        } else {
            flags = flagRepository.findByReporterIdOrderByCreatedAtDesc(userId).stream()
                    .filter(f -> status == null || f.getStatus() == status)
                    .toList();
        }
        return flags.stream().map(this::toFlagResponse).toList();
    }

    @Transactional
    public ListingFlagResponse reviewFlag(Long verifierId, Long flagId, ReviewFlagDto dto) {
        User verifier = userRepository.findById(verifierId)
                .orElseThrow(() -> new ResourceNotFoundException("Verifier not found"));
        if (verifier.getRole() != UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Only network verifiers can review flagged listings");
        }

        ListingFlag flag = flagRepository.findById(flagId)
                .orElseThrow(() -> new ResourceNotFoundException("Listing flag not found"));
        if (flag.getStatus() == FlagStatus.APPROVED_LISTING || flag.getStatus() == FlagStatus.REJECTED_LISTING) {
            throw new ConflictException("This flag has already been resolved");
        }

        Material listing = materialRepository.findByIdForUpdate(flag.getListing().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));

        String prevFlagStatus = flag.getStatus().name();
        String decision = dto.decision().trim().toUpperCase(Locale.ROOT);
        flag.setVerifier(verifier);
        flag.setResolutionNotes(dto.resolutionNotes());

        if ("UNDER_REVIEW".equals(decision) || "REQUEST_INFO".equals(decision)) {
            flag.setStatus(FlagStatus.UNDER_REVIEW);
            flagRepository.save(flag);
            notificationService.notifyUser(
                    listing.getSupplier(),
                    "Additional info requested on flagged listing",
                    "Verifier marked \"" + listing.getTitle() + "\" UNDER_REVIEW: " + (dto.resolutionNotes() != null ? dto.resolutionNotes() : "Provide composition/safety proof"),
                    NotificationType.VERIFICATION,
                    "LISTING",
                    listing.getId(),
                    "/listings/manage",
                    "FLAG_INFO_" + flag.getId()
            );
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    "LISTING_MODERATION",
                    listing.getSupplier().getEmail(),
                    listing.getSupplier().getName(),
                    listing.getSupplier().getPreferredLanguage(),
                    "FLAG_INFO_MAIL_" + flag.getId(),
                    "Information Requested: " + listing.getTitle(),
                    "Verifier requested clarification on \"" + listing.getTitle() + "\": " + (dto.resolutionNotes() != null ? dto.resolutionNotes() : "Please update listing specifications."),
                    java.util.Map.of("listingId", String.valueOf(listing.getId()), "status", "UNDER_REVIEW")
            ));
            auditLogService.record(verifier, "FLAG_UNDER_REVIEW", "LISTING_FLAG", flag.getId(),
                    "FLG-" + flag.getId(), prevFlagStatus, "UNDER_REVIEW", dto.resolutionNotes());
            return toFlagResponse(flag);
        }

        flag.setResolvedAt(LocalDateTime.now());

        if ("APPROVE_LISTING".equals(decision)) {
            flag.setStatus(FlagStatus.APPROVED_LISTING);
            flagRepository.save(flag);

            boolean stillFlagged = flagRepository.existsByListingIdAndStatusIn(
                    listing.getId(), List.of(FlagStatus.OPEN, FlagStatus.UNDER_REVIEW));
            if (!stillFlagged) {
                if (listing.getAvailableQuantity().compareTo(BigDecimal.ZERO) == 0) {
                    listing.setStatus(MaterialStatus.EXHAUSTED);
                } else if (listing.getReservedQuantity().compareTo(BigDecimal.ZERO) > 0) {
                    listing.setStatus(MaterialStatus.PARTIALLY_RESERVED);
                } else {
                    listing.setStatus(MaterialStatus.ACTIVE);
                }
                materialRepository.save(listing);
            }
            for (User u : List.of(listing.getSupplier(), flag.getReporter())) {
                notificationService.notifyUser(
                        u,
                        "Flag dismissed — listing approved",
                        "Verifier approved \"" + listing.getTitle() + "\" after review.",
                        NotificationType.FLAG_RESOLVED,
                        "LISTING",
                        listing.getId(),
                        "/marketplace",
                        "FLAG_APP_" + flag.getId() + "_" + u.getId()
                );
                eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                        "LISTING_MODERATION",
                        u.getEmail(),
                        u.getName(),
                        u.getPreferredLanguage(),
                        "FLAG_APP_MAIL_" + flag.getId() + "_" + u.getId(),
                        "Moderation Result: " + listing.getTitle() + " Approved",
                        "Verifier approved listing \"" + listing.getTitle() + "\". Notes: " + (dto.resolutionNotes() != null ? dto.resolutionNotes() : "Compliant"),
                        java.util.Map.of("listingId", String.valueOf(listing.getId()), "status", "APPROVED_LISTING")
                ));
            }
            auditLogService.record(verifier, "FLAG_APPROVED", "LISTING_FLAG", flag.getId(),
                    "FLG-" + flag.getId(), prevFlagStatus, "APPROVED_LISTING", dto.resolutionNotes());
        } else if ("REJECT_LISTING".equals(decision)) {
            flag.setStatus(FlagStatus.REJECTED_LISTING);
            flagRepository.save(flag);
            listing.setStatus(MaterialStatus.SUSPENDED);
            materialRepository.save(listing);

            for (User u : List.of(listing.getSupplier(), flag.getReporter())) {
                notificationService.notifyUser(
                        u,
                        "Listing suspended by verifier",
                        "Listing \"" + listing.getTitle() + "\" was suspended after moderation review.",
                        NotificationType.FLAG_RESOLVED,
                        "LISTING",
                        listing.getId(),
                        "/verifier/workspace",
                        "FLAG_REJ_" + flag.getId() + "_" + u.getId()
                );
                eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                        "LISTING_MODERATION",
                        u.getEmail(),
                        u.getName(),
                        u.getPreferredLanguage(),
                        "FLAG_REJ_MAIL_" + flag.getId() + "_" + u.getId(),
                        "Moderation Result: " + listing.getTitle() + " Suspended",
                        "Verifier suspended listing \"" + listing.getTitle() + "\". Notes: " + (dto.resolutionNotes() != null ? dto.resolutionNotes() : "Policy review"),
                        java.util.Map.of("listingId", String.valueOf(listing.getId()), "status", "SUSPENDED")
                ));
            }
            auditLogService.record(verifier, "FLAG_REJECTED_SUSPENDED", "LISTING_FLAG", flag.getId(),
                    "FLG-" + flag.getId(), prevFlagStatus, "REJECTED_LISTING", dto.resolutionNotes());
        } else {
            throw new BusinessValidationException("Decision must be APPROVE_LISTING, REJECT_LISTING, or UNDER_REVIEW");
        }

        return toFlagResponse(flag);
    }

    @Transactional
    public ExchangeResponse verifyExchange(Long verifierId, Long exchangeId, VerifyExchangeDto dto) {
        User verifier = userRepository.findById(verifierId)
                .orElseThrow(() -> new ResourceNotFoundException("Verifier not found"));
        if (verifier.getRole() != UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Only network verifiers can verify exchanges");
        }

        Exchange exchange = exchangeRepository.findByIdForUpdate(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        String prevStatus = exchange.getStatus().name();
        if (exchange.getStatus() != ExchangeStatus.COMPLETED && exchange.getStatus() != ExchangeStatus.DISPUTED) {
            throw new ConflictException("Only COMPLETED or DISPUTED exchanges can be verified (current: " + exchange.getStatus() + ")");
        }

        if (dto.decision() != VerificationDecision.REJECTED && dto.verifiedQty().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessValidationException("Verified quantity must be positive when approving an exchange");
        }

        ExchangeVerification verification = new ExchangeVerification();
        verification.setExchange(exchange);
        verification.setVerifier(verifier);
        verification.setDecision(dto.decision());
        verification.setVerifiedQty(dto.decision() == VerificationDecision.REJECTED ? BigDecimal.ZERO : dto.verifiedQty());
        verification.setNotes(dto.notes());
        verification.setVerifiedAt(LocalDateTime.now());
        verificationRepository.save(verification);

        if (dto.decision() == VerificationDecision.REJECTED) {
            exchange.setStatus(ExchangeStatus.CANCELLED);
            exchange.setTrackingStatus(DeliveryTrackingStatus.CANCELLED);
            exchange.setVerifiedQty(BigDecimal.ZERO);
            deliveryService.invalidateActiveOtps(exchange.getId());

            Material listing = materialRepository.findByIdForUpdate(exchange.getListing().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
            BigDecimal restored = exchange.getAgreedQty();
            listing.setAvailableQuantity(listing.getAvailableQuantity().add(restored));
            listing.setReservedQuantity(listing.getReservedQuantity().subtract(restored).max(BigDecimal.ZERO));
            if (listing.getStatus() == MaterialStatus.EXHAUSTED || listing.getStatus() == MaterialStatus.PARTIALLY_RESERVED) {
                listing.setStatus(listing.getReservedQuantity().compareTo(BigDecimal.ZERO) > 0
                        ? MaterialStatus.PARTIALLY_RESERVED
                        : MaterialStatus.ACTIVE);
            }
            materialRepository.save(listing);
        } else {
            exchange.setStatus(ExchangeStatus.VERIFIED);
            exchange.setVerifiedQty(dto.verifiedQty());
            if (exchange.getCompletedAt() == null) {
                exchange.setCompletedAt(LocalDateTime.now());
            }
        }

        exchange = exchangeRepository.save(exchange);
        auditLogService.record(verifier, "EXCHANGE_" + dto.decision().name(), "EXCHANGE", exchange.getId(),
                "EX-" + exchange.getId(), prevStatus, exchange.getStatus().name(), dto.notes());

        String notifyMsg = "Exchange #" + exchange.getId() + " marked " + exchange.getStatus()
                + " (verified qty: " + exchange.getVerifiedQty() + " " + exchange.getListing().getUnit() + ")";
        notificationService.notifyUser(exchange.getSupplier(), "Exchange verification updated", notifyMsg, NotificationType.EXCHANGE_VERIFIED, "EXCHANGE", exchange.getId());
        notificationService.notifyUser(exchange.getBuyer(), "Exchange verification updated", notifyMsg, NotificationType.EXCHANGE_VERIFIED, "EXCHANGE", exchange.getId());

        String evType = exchange.getStatus() == ExchangeStatus.CANCELLED ? "EXCHANGE_CANCELLED" : "EXCHANGE_VERIFIED";
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                evType, exchange.getSupplier().getEmail(), exchange.getSupplier().getName(),
                exchange.getSupplier().getPreferredLanguage(), evType + "_SUP_" + exchange.getId(),
                "Exchange #" + exchange.getId() + " Verification Update", notifyMsg,
                java.util.Map.of("exchangeId", String.valueOf(exchange.getId()))
        ));
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                evType, exchange.getBuyer().getEmail(), exchange.getBuyer().getName(),
                exchange.getBuyer().getPreferredLanguage(), evType + "_BUY_" + exchange.getId(),
                "Exchange #" + exchange.getId() + " Verification Update", notifyMsg,
                java.util.Map.of("exchangeId", String.valueOf(exchange.getId()))
        ));

        return exchangeService.toResponse(exchange);
    }

    @Transactional
    public ExchangeResponse intimateSupplierOnDispute(Long verifierId, Long exchangeId, String message, String requestedResolution) {
        User verifier = userRepository.findById(verifierId)
                .orElseThrow(() -> new ResourceNotFoundException("Verifier not found"));
        if (verifier.getRole() != UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Only network verifiers can intimate suppliers on disputes");
        }
        Exchange exchange = exchangeRepository.findByIdForUpdate(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        if (exchange.getStatus() != ExchangeStatus.DISPUTED) {
            throw new ConflictException("Only DISPUTED exchanges can be intimated to the supplier");
        }
        String resType = (requestedResolution != null && !requestedResolution.isBlank())
                ? requestedResolution.trim().toUpperCase(Locale.ROOT)
                : "EXCHANGE_OR_REFUND";
        String msgText = (message != null && !message.isBlank())
                ? message.trim()
                : "Please resolve the buyer's dispute by offering a replacement exchange or refund within 24 hours. Failure to respond results in a warning at 24h, a 1-month selling ban with suspended listings at 48h, and permanent account blacklisting with management refund at 7 days.";

        exchange.setVerifierIntimatedAt(Instant.now());
        exchange.setVerifierIntimationMessage(msgText);
        exchange.setVerifierRequestedResolution(resType);
        exchange.setDisputeEscalationLevel(0);
        Exchange saved = exchangeRepository.save(exchange);

        User supplier = exchange.getSupplier();
        String qtyDisplay = exchange.getAgreedQty() + " " + exchange.getListing().getUnit();
        notificationService.notifyUser(
                supplier,
                "Verifier Dispute Notice: EX-" + exchangeId,
                msgText,
                NotificationType.DISPUTE,
                "EXCHANGE",
                exchangeId,
                "/exchanges?exchangeId=" + exchangeId,
                null
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "EXCHANGE_DISPUTE",
                supplier.getEmail(),
                supplier.getName(),
                supplier.getPreferredLanguage(),
                "VER_INTIMATE_" + exchangeId + "_" + System.nanoTime(),
                "URGENT Verifier Dispute Notice — Exchange #" + exchangeId,
                msgText,
                java.util.Map.of(
                        "exchangeId", String.valueOf(exchangeId),
                        "materialTitle", exchange.getListing().getTitle(),
                        "quantity", qtyDisplay,
                        "buyerOrg", exchange.getBuyer().getName(),
                        "supplierOrg", supplier.getName(),
                        "status", "DISPUTED — ACTION REQUIRED (" + resType + ")",
                        "nextAction", "Respond in Exchanges -> Dispute Panel within 24h (Warning at 24h, 1-month ban at 48h, permanent blacklist at 7d)"
                )
        ));
        auditLogService.record(verifier, "VERIFIER_INTIMATED_SUPPLIER", "EXCHANGE", exchangeId,
                "EX-" + exchangeId, "DISPUTED", resType, msgText);
        return exchangeService.toResponse(saved);
    }

    @Transactional
    public ExchangeResponse issueManagementRefund(Long verifierId, Long exchangeId, String notes) {
        User verifier = userRepository.findById(verifierId)
                .orElseThrow(() -> new ResourceNotFoundException("Verifier not found"));
        if (verifier.getRole() != UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Only network verifiers can issue management refunds");
        }
        Exchange exchange = exchangeRepository.findByIdForUpdate(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        if (exchange.getStatus() != ExchangeStatus.DISPUTED) {
            throw new ConflictException("Management refund can only be issued on a DISPUTED exchange");
        }

        BigDecimal unitPrice = exchange.getRequest().getQuotedPrice() != null
                ? exchange.getRequest().getQuotedPrice()
                : (exchange.getListing().getUnitPrice() != null ? exchange.getListing().getUnitPrice() : BigDecimal.ZERO);
        BigDecimal refundAmt = unitPrice.multiply(exchange.getAgreedQty());

        exchange.setManagementRefundIssued(true);
        exchange.setManagementRefundAmount(refundAmt);
        exchange.setManagementRefundAt(Instant.now());
        exchange.setStatus(ExchangeStatus.CANCELLED);
        exchange.setTrackingStatus(DeliveryTrackingStatus.CANCELLED);
        exchange.setVerifiedQty(BigDecimal.ZERO);
        deliveryService.invalidateActiveOtps(exchange.getId());
        Exchange saved = exchangeRepository.save(exchange);

        ExchangeVerification ev = new ExchangeVerification();
        ev.setExchange(exchange);
        ev.setVerifier(verifier);
        ev.setDecision(VerificationDecision.REJECTED);
        ev.setVerifiedQty(BigDecimal.ZERO);
        ev.setNotes("Management refund issued (" + refundAmt + "). " + (notes != null ? notes.trim() : ""));
        ev.setVerifiedAt(LocalDateTime.now());
        verificationRepository.save(ev);

        String msg = "Management issued a full refund of INR " + refundAmt + " for disputed Exchange #" + exchangeId + ".";
        notificationService.notifyUser(exchange.getBuyer(), "Management refund issued", msg,
                NotificationType.DISPUTE, "EXCHANGE", exchangeId, "/exchanges?exchangeId=" + exchangeId, null);
        notificationService.notifyUser(exchange.getSupplier(), "Dispute closed with management refund", msg,
                NotificationType.DISPUTE, "EXCHANGE", exchangeId, "/exchanges?exchangeId=" + exchangeId, null);

        auditLogService.record(verifier, "MANAGEMENT_REFUND_ISSUED", "EXCHANGE", exchangeId,
                "EX-" + exchangeId, "DISPUTED", "CANCELLED_REFUNDED", ev.getNotes());
        return exchangeService.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ExchangeVerificationResponse> getAllVerifications() {
        return verificationRepository.findAllByOrderByVerifiedAtDesc()
                .stream()
                .map(v -> new ExchangeVerificationResponse(
                        v.getId(), v.getExchange().getId(), v.getVerifier().getId(),
                        v.getVerifier().getName(), v.getDecision(), v.getVerifiedQty(),
                        v.getNotes(), v.getVerifiedAt()))
                .toList();
    }

    private ListingFlagResponse toFlagResponse(ListingFlag flag) {
        Material m = flag.getListing();
        String supplierOrg = businessProfileRepository.findByUserId(m.getSupplier().getId())
                .map(BusinessProfile::getOrganizationName).orElse(m.getSupplier().getName());
        return new ListingFlagResponse(
                flag.getId(),
                m.getId(),
                m.getTitle(),
                m.getStatus(),
                m.getSupplier().getId(),
                supplierOrg,
                flag.getReporter().getId(),
                flag.getReporter().getName(),
                flag.getVerifier() != null ? flag.getVerifier().getId() : null,
                flag.getVerifier() != null ? flag.getVerifier().getName() : null,
                flag.getReason(),
                flag.getDescription(),
                flag.getStatus(),
                flag.getResolutionNotes(),
                flag.getCreatedAt(),
                flag.getResolvedAt()
        );
    }
}
