package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.FlagListingDto;
import com.loopora.loopora_backend.dto.request.ReviewFlagDto;
import com.loopora.loopora_backend.dto.request.VerifyExchangeDto;
import com.loopora.loopora_backend.dto.response.ExchangeResponse;
import com.loopora.loopora_backend.dto.response.ExchangeVerificationResponse;
import com.loopora.loopora_backend.dto.response.ListingFlagResponse;
import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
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

    public ModerationAndVerificationService(
            ListingFlagRepository flagRepository,
            MaterialRepository materialRepository,
            UserRepository userRepository,
            BusinessProfileRepository businessProfileRepository,
            ExchangeRepository exchangeRepository,
            ExchangeVerificationRepository verificationRepository,
            ExchangeService exchangeService,
            NotificationService notificationService) {
        this.flagRepository = flagRepository;
        this.materialRepository = materialRepository;
        this.userRepository = userRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.exchangeRepository = exchangeRepository;
        this.verificationRepository = verificationRepository;
        this.exchangeService = exchangeService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ListingFlagResponse flagListing(Long reporterId, Long listingId, FlagListingDto dto) {
        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Material listing = materialRepository.findByIdForUpdate(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));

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
                listing.getId()
        );
        notificationService.notifyVerifiers(
                "New listing flag submitted",
                "Listing \"" + listing.getTitle() + "\" was flagged for " + dto.reason(),
                NotificationType.FLAG_CREATED,
                "FLAG",
                flag.getId()
        );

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
            flags = flagRepository.findByReporterIdOrderByCreatedAtDesc(userId);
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

        String decision = dto.decision().trim().toUpperCase(Locale.ROOT);
        flag.setVerifier(verifier);
        flag.setResolutionNotes(dto.resolutionNotes());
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
            notificationService.notifyUser(
                    listing.getSupplier(),
                    "Flag dismissed — listing approved",
                    "Verifier approved \"" + listing.getTitle() + "\" back to the marketplace.",
                    NotificationType.FLAG_RESOLVED,
                    "LISTING",
                    listing.getId()
            );
        } else if ("REJECT_LISTING".equals(decision)) {
            flag.setStatus(FlagStatus.REJECTED_LISTING);
            flagRepository.save(flag);
            listing.setStatus(MaterialStatus.SUSPENDED);
            materialRepository.save(listing);

            notificationService.notifyUser(
                    listing.getSupplier(),
                    "Listing suspended by verifier",
                    "Your listing \"" + listing.getTitle() + "\" was suspended after moderation review.",
                    NotificationType.FLAG_RESOLVED,
                    "LISTING",
                    listing.getId()
            );
        } else {
            throw new BusinessValidationException("Decision must be APPROVE_LISTING or REJECT_LISTING");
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

        Exchange exchange = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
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
            exchange.setVerifiedQty(BigDecimal.ZERO);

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

        String notifyMsg = "Exchange #" + exchange.getId() + " marked " + exchange.getStatus()
                + " (verified qty: " + exchange.getVerifiedQty() + " " + exchange.getListing().getUnit() + ")";
        notificationService.notifyUser(exchange.getSupplier(), "Exchange verification updated", notifyMsg, NotificationType.EXCHANGE_VERIFIED, "EXCHANGE", exchange.getId());
        notificationService.notifyUser(exchange.getBuyer(), "Exchange verification updated", notifyMsg, NotificationType.EXCHANGE_VERIFIED, "EXCHANGE", exchange.getId());

        return exchangeService.toResponse(exchange);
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
