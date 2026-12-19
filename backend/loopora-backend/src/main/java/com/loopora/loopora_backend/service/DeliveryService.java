package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.UpdateDeliveryTrackingDto;
import com.loopora.loopora_backend.entity.DeliveryOtp;
import com.loopora.loopora_backend.entity.DeliveryTrackingEvent;
import com.loopora.loopora_backend.entity.Exchange;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.DeliveryOtpRepository;
import com.loopora.loopora_backend.repository.DeliveryTrackingEventRepository;
import com.loopora.loopora_backend.repository.ExchangeRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class DeliveryService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final ExchangeRepository exchangeRepository;
    private final DeliveryTrackingEventRepository trackingRepository;
    private final DeliveryOtpRepository otpRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${app.delivery-otp.enabled:true}")
    private boolean otpEnabled;

    @Value("${app.delivery-otp.length:6}")
    private int otpLength;

    @Value("${app.delivery-otp.max-attempts:5}")
    private int maxAttempts;

    @Value("${app.delivery-otp.validity-minutes:10}")
    private int validityMinutes;

    @Value("${app.delivery-otp.resend-cooldown-seconds:60}")
    private int resendCooldownSeconds;

    public DeliveryService(
            ExchangeRepository exchangeRepository,
            DeliveryTrackingEventRepository trackingRepository,
            DeliveryOtpRepository otpRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            ApplicationEventPublisher eventPublisher) {
        this.exchangeRepository = exchangeRepository;
        this.trackingRepository = trackingRepository;
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTrackingSummary(Long userId, UserRole role, Long exchangeId) {
        Exchange ex = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        boolean isVerifierAllowed = role == UserRole.NETWORK_VERIFIER
                && (ex.getStatus() == ExchangeStatus.COMPLETED || ex.getStatus() == ExchangeStatus.DISPUTED
                || ex.getStatus() == ExchangeStatus.VERIFIED || ex.getStatus() == ExchangeStatus.CANCELLED);
        if (!isVerifierAllowed && !ex.getSupplier().getId().equals(userId) && !ex.getBuyer().getId().equals(userId)) {
            throw new ForbiddenOperationException("Unauthorized delivery tracking view");
        }

        List<Map<String, Object>> events = trackingRepository.findByExchangeIdOrderByOccurredAtDesc(exchangeId).stream()
                .map(ev -> Map.<String, Object>of(
                        "id", ev.getId(),
                        "status", ev.getStatus(),
                        "fulfillmentMode", ev.getFulfillmentMode(),
                        "carrierName", ev.getCarrierName() != null ? ev.getCarrierName() : "",
                        "trackingReference", ev.getTrackingReference() != null ? ev.getTrackingReference() : "",
                        "locationNote", ev.getLocationNote() != null ? ev.getLocationNote() : "",
                        "notes", ev.getNotes() != null ? ev.getNotes() : "",
                        "updatedByName", ev.getUpdatedBy() != null ? ev.getUpdatedBy().getName() : "System",
                        "occurredAt", ev.getOccurredAt()
                ))
                .toList();

        Optional<DeliveryOtp> latestOtp = otpRepository.findTopByExchangeIdOrderByCreatedAtDesc(exchangeId);
        Map<String, Object> otpMeta = new LinkedHashMap<>();
        otpMeta.put("enabled", otpEnabled);
        otpMeta.put("otpVerified", ex.getOtpVerifiedAt() != null);
        otpMeta.put("otpVerifiedAt", ex.getOtpVerifiedAt());
        if (latestOtp.isPresent()) {
            DeliveryOtp otp = latestOtp.get();
            boolean isActive = otp.getUsedAt() == null
                    && otp.getInvalidatedAt() == null
                    && otp.getExpiresAt().isAfter(Instant.now())
                    && otp.getScheduleVersion() == ex.getScheduleVersion();
            otpMeta.put("active", isActive);
            otpMeta.put("expiresAt", otp.getExpiresAt());
            otpMeta.put("attemptCount", otp.getAttemptCount());
            otpMeta.put("maxAttempts", otp.getMaxAttempts());
            otpMeta.put("resendAvailableAt", otp.getResendCooldownUntil());
        } else {
            otpMeta.put("active", false);
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("exchangeId", ex.getId());
        res.put("listingTitle", ex.getListing().getTitle());
        res.put("agreedQty", ex.getAgreedQty());
        res.put("unit", ex.getListing().getUnit());
        res.put("pickupSlot", ex.getPickupSlot());
        res.put("collectionLocation", ex.getCollectionLocation());
        res.put("currentStatus", ex.getTrackingStatus());
        res.put("fulfillmentMode", ex.getFulfillmentMode());
        res.put("carrierName", ex.getCarrierName());
        res.put("trackingReference", ex.getTrackingReference());
        res.put("trackingUpdatedAt", ex.getTrackingUpdatedAt());
        res.put("otpStatus", otpMeta);
        res.put("events", events);
        return res;
    }

    @Transactional
    public Map<String, Object> updateTracking(Long userId, Long exchangeId, UpdateDeliveryTrackingDto dto) {
        Exchange ex = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!ex.getSupplier().getId().equals(userId)) {
            throw new ForbiddenOperationException("Only the supplying organization can update delivery tracking");
        }
        if (ex.getFulfillmentMode() != FulfillmentMode.COURIER_SHIPPING) {
            throw new ConflictException("Delivery tracking is only used when delivery to buyer's location is requested");
        }
        if (ex.getStatus() == ExchangeStatus.CANCELLED || ex.getStatus() == ExchangeStatus.VERIFIED) {
            throw new ConflictException("Tracking cannot be changed once exchange is finalized");
        }

        DeliveryTrackingStatus current = ex.getTrackingStatus();
        DeliveryTrackingStatus target = dto.status();
        validateTransition(current, target, dto.fulfillmentMode() != null ? dto.fulfillmentMode() : ex.getFulfillmentMode());
        if (target == DeliveryTrackingStatus.HANDOVER_SUCCESSFUL && ex.getOtpVerifiedAt() == null) {
            throw new ConflictException("Please verify the buyer's 6-digit handover OTP before marking handover successful");
        }

        if (dto.fulfillmentMode() != null) {
            ex.setFulfillmentMode(dto.fulfillmentMode());
        }
        if (dto.carrierName() != null) {
            ex.setCarrierName(dto.carrierName().trim());
        }
        if (dto.trackingReference() != null) {
            ex.setTrackingReference(dto.trackingReference().trim());
        }
        ex.setTrackingStatus(target);

        if (target == DeliveryTrackingStatus.CANCELLED) {
            ex.setStatus(ExchangeStatus.CANCELLED);
            invalidateActiveOtps(exchangeId);
        } else if (target == DeliveryTrackingStatus.DISPUTED) {
            ex.setStatus(ExchangeStatus.DISPUTED);
        } else if (target == DeliveryTrackingStatus.RESCHEDULED) {
            invalidateActiveOtps(exchangeId);
        }
        exchangeRepository.save(ex);

        recordEvent(ex, target, ex.getFulfillmentMode(), ex.getCarrierName(), ex.getTrackingReference(),
                dto.locationNote(), dto.notes(), actor);

        String eventType = switch (target) {
            case SHIPPED -> "SHIPMENT_UPDATE";
            case OUT_FOR_DELIVERY -> "OUT_FOR_DELIVERY";
            case HANDOVER_SUCCESSFUL -> "HANDOVER_COMPLETED";
            case RESCHEDULED -> "EXCHANGE_RESCHEDULED";
            case CANCELLED -> "EXCHANGE_CANCELLED";
            case DELIVERY_FAILED, DISPUTED -> "EXCHANGE_DISPUTE";
            default -> null;
        };

        User other = ex.getSupplier().getId().equals(userId) ? ex.getBuyer() : ex.getSupplier();
        notificationService.notifyUser(
                other,
                "Delivery tracking updated: " + target,
                "Exchange #" + exchangeId + " (" + ex.getListing().getTitle() + ") moved to " + target,
                NotificationType.DELIVERY,
                "EXCHANGE",
                exchangeId,
                "/exchanges?exchangeId=" + exchangeId,
                null
        );

        if (eventType != null) {
            Map<String, String> vars = Map.ofEntries(
                    Map.entry("exchangeId", String.valueOf(exchangeId)),
                    Map.entry("materialTitle", ex.getListing().getTitle()),
                    Map.entry("category", ex.getListing().getCategory().name()),
                    Map.entry("quantity", ex.getAgreedQty() + " " + ex.getListing().getUnit()),
                    Map.entry("supplierOrg", ex.getSupplier().getName()),
                    Map.entry("buyerOrg", ex.getBuyer().getName()),
                    Map.entry("schedule", ex.getPickupSlot() != null ? ex.getPickupSlot().toString() : "TBD"),
                    Map.entry("location", ex.getCollectionLocation() != null ? ex.getCollectionLocation() : "Coordinate in workspace"),
                    Map.entry("status", target.name()),
                    Map.entry("nextAction", "Review delivery milestones and handover details in MATLOOP")
            );
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    eventType,
                    other.getEmail(),
                    other.getName(),
                    other.getPreferredLanguage(),
                    "TRACK_EMAIL_" + exchangeId + "_" + target.name() + "_" + System.nanoTime(),
                    "MATLOOP Delivery Update (" + target + ") — Exchange #" + exchangeId,
                    "Hello " + other.getName() + ",\n\nExchange #" + exchangeId + " (" + ex.getListing().getTitle()
                            + ") delivery tracking status is now " + target + ".",
                    vars
            ));
        }

        return getTrackingSummary(userId, actor.getRole(), exchangeId);
    }

    @Transactional
    public Map<String, Object> rollbackTracking(Long userId, Long exchangeId, String notes) {
        Exchange ex = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!ex.getSupplier().getId().equals(userId)) {
            throw new ForbiddenOperationException("Only the supplying organization can roll back delivery tracking");
        }
        if (ex.getFulfillmentMode() != FulfillmentMode.COURIER_SHIPPING) {
            throw new ConflictException("Delivery tracking is only used for carrier shipping orders");
        }
        if (ex.getStatus() == ExchangeStatus.COMPLETED
                || ex.getStatus() == ExchangeStatus.VERIFIED
                || ex.getStatus() == ExchangeStatus.CANCELLED) {
            throw new ConflictException("Tracking cannot be rolled back once the exchange is " + ex.getStatus());
        }

        DeliveryTrackingStatus current = ex.getTrackingStatus();
        DeliveryTrackingStatus previous = switch (current) {
            case HANDOVER_SUCCESSFUL -> {
                ex.setOtpVerifiedAt(null);
                yield DeliveryTrackingStatus.HANDOVER_PENDING;
            }
            case HANDOVER_PENDING -> {
                invalidateActiveOtps(exchangeId);
                ex.setOtpVerifiedAt(null);
                yield DeliveryTrackingStatus.OUT_FOR_DELIVERY;
            }
            case OUT_FOR_DELIVERY -> DeliveryTrackingStatus.SHIPPED;
            case SHIPPED, DELIVERY_FAILED, RESCHEDULED -> DeliveryTrackingStatus.ACCEPTED;
            default -> throw new ConflictException("Delivery tracking is already at the initial stage (" + current + ")");
        };

        ex.setTrackingStatus(previous);
        exchangeRepository.save(ex);

        String rollbackNote = "Rolled back from " + current + " to " + previous
                + (notes != null && !notes.isBlank() ? ": " + notes.trim() : "");
        recordEvent(ex, previous, ex.getFulfillmentMode(), ex.getCarrierName(), ex.getTrackingReference(),
                null, rollbackNote, actor);

        notificationService.notifyUser(
                ex.getBuyer(),
                "Delivery stage rolled back: " + previous,
                "Supplier rolled back Exchange #" + exchangeId + " (" + ex.getListing().getTitle() + ") from " + current + " to " + previous + ".",
                NotificationType.DELIVERY,
                "EXCHANGE",
                exchangeId,
                "/exchanges?exchangeId=" + exchangeId,
                null
        );

        return getTrackingSummary(userId, actor.getRole(), exchangeId);
    }

    @Transactional
    public Map<String, Object> requestDeliveryOtp(Long userId, Long exchangeId) {
        Exchange ex = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        if (!ex.getSupplier().getId().equals(userId) && !ex.getBuyer().getId().equals(userId)) {
            throw new ForbiddenOperationException("Only exchange participants can request delivery OTP");
        }
        return generateAndDispatchOtpInternal(ex, false);
    }

    @Transactional
    public void generateScheduledOtpIfEligible(Exchange ex) {
        boolean alreadyExistsForSchedule = otpRepository
                .findByExchangeIdAndUsedAtIsNullAndInvalidatedAtIsNull(ex.getId())
                .stream()
                .anyMatch(o -> o.getScheduleVersion() == ex.getScheduleVersion() && o.getExpiresAt().isAfter(Instant.now()));
        if (alreadyExistsForSchedule || ex.getOtpVerifiedAt() != null) {
            return;
        }
        generateAndDispatchOtpInternal(ex, true);
    }

    private Map<String, Object> generateAndDispatchOtpInternal(Exchange ex, boolean schedulerInitiated) {
        if (!otpEnabled) {
            throw new BusinessValidationException("Delivery handover OTP is currently disabled");
        }
        if (ex.getStatus() == ExchangeStatus.CANCELLED || ex.getStatus() == ExchangeStatus.VERIFIED) {
            throw new ConflictException("Delivery OTP cannot be generated for a finalized or cancelled exchange");
        }

        Instant now = Instant.now();
        Optional<DeliveryOtp> latest = otpRepository.findTopByExchangeIdOrderByCreatedAtDesc(ex.getId());
        if (!schedulerInitiated && latest.isPresent()) {
            DeliveryOtp prev = latest.get();
            if (prev.getUsedAt() == null && prev.getInvalidatedAt() == null
                    && prev.getResendCooldownUntil() != null
                    && prev.getResendCooldownUntil().isAfter(now)) {
                throw new ConflictException("Please wait before requesting a new delivery OTP");
            }
        }

        invalidateActiveOtps(ex.getId());

        String rawOtp = generateNumericOtp(Math.max(4, Math.min(8, otpLength)));
        String salt = randomHexSalt();
        String hash = hashOtp(salt, ex.getId(), ex.getScheduleVersion(), rawOtp);

        DeliveryOtp entity = new DeliveryOtp();
        entity.setExchange(ex);
        entity.setScheduleVersion(ex.getScheduleVersion());
        entity.setOtpSalt(salt);
        entity.setOtpHash(hash);
        entity.setExpiresAt(now.plus(Math.max(1, validityMinutes), ChronoUnit.MINUTES));
        entity.setMaxAttempts(Math.max(1, maxAttempts));
        entity.setResendCooldownUntil(now.plusSeconds(Math.max(5, resendCooldownSeconds)));
        otpRepository.save(entity);

        User buyer = ex.getBuyer();
        String qtyDisplay = ex.getAgreedQty() + " " + ex.getListing().getUnit();
        String scheduleDisplay = ex.getPickupSlot() != null ? ex.getPickupSlot().toString() : "As scheduled";
        String locationDisplay = ex.getCollectionLocation() != null ? ex.getCollectionLocation() : "Pickup location";
        String otpMessage = "Your 6-digit handover OTP for Exchange #" + ex.getId()
                + " (" + ex.getListing().getTitle() + " - " + qtyDisplay + ") is " + rawOtp
                + ". Valid for " + validityMinutes + " minutes. Tell this code to the supplier only at physical handover.";
        Map<String, String> otpVars = Map.ofEntries(
                Map.entry("exchangeId", String.valueOf(ex.getId())),
                Map.entry("otp", rawOtp),
                Map.entry("supplierOrg", ex.getSupplier().getName()),
                Map.entry("buyerOrg", buyer.getName()),
                Map.entry("materialTitle", ex.getListing().getTitle()),
                Map.entry("category", ex.getListing().getCategory().name()),
                Map.entry("quantity", qtyDisplay),
                Map.entry("schedule", scheduleDisplay),
                Map.entry("location", locationDisplay),
                Map.entry("status", "HANDOVER_PENDING"),
                Map.entry("nextAction", "Share this 6-digit OTP with the supplier at physical handover (valid for " + validityMinutes + " minutes)")
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "DELIVERY_OTP",
                buyer.getEmail(),
                buyer.getName(),
                buyer.getPreferredLanguage(),
                "DELIVERY_OTP_" + ex.getId() + "_" + ex.getScheduleVersion() + "_" + entity.getId(),
                "MATLOOP Delivery Handover OTP (" + rawOtp + ") — Exchange #" + ex.getId(),
                otpMessage,
                otpVars
        ));

        notificationService.notifyUser(
                buyer,
                "Handover OTP: " + rawOtp + " (Exchange #" + ex.getId() + ")",
                otpMessage,
                NotificationType.OTP,
                "EXCHANGE",
                ex.getId(),
                "/exchanges?exchangeId=" + ex.getId(),
                "DELIVERY_OTP_NOTIF_" + ex.getId() + "_" + ex.getScheduleVersion() + "_" + entity.getId()
        );

        return Map.of(
                "exchangeId", ex.getId(),
                "status", "OTP_DISPATCHED",
                "expiresAt", entity.getExpiresAt(),
                "resendAvailableAt", entity.getResendCooldownUntil(),
                "sentToEmail", maskEmail(buyer.getEmail())
        );
    }

    @Transactional
    public Map<String, Object> verifyDeliveryOtp(Long supplierId, Long exchangeId, String rawOtp) {
        Exchange ex = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        User supplier = userRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!ex.getSupplier().getId().equals(supplierId)) {
            throw new ForbiddenOperationException("Only the supplying organization can validate the buyer's handover OTP");
        }
        if (ex.getStatus() == ExchangeStatus.CANCELLED) {
            throw new ConflictException("Cancelled exchange cannot accept OTP");
        }

        List<DeliveryOtp> candidates = otpRepository.findByExchangeIdAndUsedAtIsNullAndInvalidatedAtIsNull(exchangeId);
        DeliveryOtp active = candidates.stream()
                .filter(o -> o.getScheduleVersion() == ex.getScheduleVersion())
                .max(Comparator.comparing(DeliveryOtp::getCreatedAt))
                .orElseThrow(() -> new BusinessValidationException("No active delivery OTP found for the current schedule"));

        Instant now = Instant.now();
        if (active.getExpiresAt().isBefore(now)) {
            active.setInvalidatedAt(now);
            otpRepository.save(active);
            throw new BusinessValidationException("Delivery OTP has expired. Generate a new OTP.");
        }
        if (active.getAttemptCount() >= active.getMaxAttempts()) {
            active.setInvalidatedAt(now);
            otpRepository.save(active);
            throw new ConflictException("Maximum OTP verification attempts exceeded. Generate a new OTP.");
        }

        String candidateHash = hashOtp(active.getOtpSalt(), ex.getId(), ex.getScheduleVersion(), rawOtp.trim());
        boolean match = MessageDigest.isEqual(
                candidateHash.getBytes(StandardCharsets.UTF_8),
                active.getOtpHash().getBytes(StandardCharsets.UTF_8)
        );
        if (!match) {
            active.setAttemptCount(active.getAttemptCount() + 1);
            if (active.getAttemptCount() >= active.getMaxAttempts()) {
                active.setInvalidatedAt(now);
            }
            otpRepository.save(active);
            int remaining = Math.max(0, active.getMaxAttempts() - active.getAttemptCount());
            throw new BusinessValidationException("Invalid delivery OTP (" + remaining + " attempts remaining)");
        }

        active.setUsedAt(now);
        otpRepository.save(active);

        ex.setOtpVerifiedAt(now);
        if (ex.getStatus() != ExchangeStatus.DISPUTED && ex.getTrackingStatus() != DeliveryTrackingStatus.HANDOVER_SUCCESSFUL) {
            ex.setTrackingStatus(DeliveryTrackingStatus.HANDOVER_PENDING);
        }
        exchangeRepository.save(ex);

        recordEvent(ex, ex.getTrackingStatus(), ex.getFulfillmentMode(), ex.getCarrierName(), ex.getTrackingReference(),
                ex.getCollectionLocation(), "6-digit delivery OTP validated during handover", supplier);

        return Map.of(
                "exchangeId", ex.getId(),
                "otpVerified", true,
                "otpVerifiedAt", now,
                "trackingStatus", ex.getTrackingStatus()
        );
    }

    @Transactional
    public void invalidateActiveOtps(Long exchangeId) {
        List<DeliveryOtp> open = otpRepository.findByExchangeIdAndUsedAtIsNullAndInvalidatedAtIsNull(exchangeId);
        if (!open.isEmpty()) {
            Instant now = Instant.now();
            open.forEach(o -> o.setInvalidatedAt(now));
            otpRepository.saveAll(open);
        }
    }

    @Transactional
    public void recordSystemTrackingEvent(Exchange ex, DeliveryTrackingStatus status, String notes, User actor) {
        ex.setTrackingStatus(status);
        recordEvent(ex, status, ex.getFulfillmentMode(), ex.getCarrierName(), ex.getTrackingReference(),
                ex.getCollectionLocation(), notes, actor);
    }

    private void recordEvent(
            Exchange ex,
            DeliveryTrackingStatus status,
            FulfillmentMode mode,
            String carrier,
            String ref,
            String locationNote,
            String notes,
            User actor) {
        DeliveryTrackingEvent ev = new DeliveryTrackingEvent();
        ev.setExchange(ex);
        ev.setStatus(status);
        ev.setFulfillmentMode(mode != null ? mode : FulfillmentMode.LOCAL_COLLECTION);
        ev.setCarrierName(carrier);
        ev.setTrackingReference(ref);
        ev.setLocationNote(locationNote);
        ev.setNotes(notes);
        ev.setUpdatedBy(actor);
        ev.setOccurredAt(Instant.now());
        trackingRepository.save(ev);
    }

    private void validateTransition(DeliveryTrackingStatus current, DeliveryTrackingStatus target, FulfillmentMode mode) {
        if (target == DeliveryTrackingStatus.CANCELLED || target == DeliveryTrackingStatus.DISPUTED || target == DeliveryTrackingStatus.RESCHEDULED) {
            if (current == DeliveryTrackingStatus.HANDOVER_SUCCESSFUL || current == DeliveryTrackingStatus.CANCELLED) {
                throw new ConflictException("Cannot transition from " + current + " to " + target);
            }
            return;
        }
        if (current == target) {
            return;
        }
        boolean allowed = switch (current) {
            case ACCEPTED, RESCHEDULED -> target == DeliveryTrackingStatus.SHIPPED
                    || (mode == FulfillmentMode.LOCAL_COLLECTION
                    && (target == DeliveryTrackingStatus.OUT_FOR_DELIVERY
                    || target == DeliveryTrackingStatus.HANDOVER_PENDING));
            case SHIPPED -> target == DeliveryTrackingStatus.OUT_FOR_DELIVERY
                    || target == DeliveryTrackingStatus.HANDOVER_PENDING
                    || target == DeliveryTrackingStatus.DELIVERY_FAILED;
            case OUT_FOR_DELIVERY -> target == DeliveryTrackingStatus.HANDOVER_PENDING
                    || target == DeliveryTrackingStatus.DELIVERY_FAILED;
            case HANDOVER_PENDING -> target == DeliveryTrackingStatus.HANDOVER_SUCCESSFUL
                    || target == DeliveryTrackingStatus.DELIVERY_FAILED;
            case DELIVERY_FAILED -> target == DeliveryTrackingStatus.OUT_FOR_DELIVERY
                    || target == DeliveryTrackingStatus.HANDOVER_PENDING;
            case HANDOVER_SUCCESSFUL, CANCELLED, DISPUTED -> false;
        };
        if (!allowed) {
            throw new ConflictException("Invalid delivery tracking transition: " + current + " -> " + target);
        }
    }

    private String generateNumericOtp(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(SECURE_RANDOM.nextInt(10));
        }
        return sb.toString();
    }

    private String randomHexSalt() {
        byte[] bytes = new byte[16];
        SECURE_RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    private String hashOtp(String salt, Long exchangeId, int scheduleVersion, String rawOtp) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            String payload = salt + ":" + exchangeId + ":" + scheduleVersion + ":" + rawOtp;
            byte[] digest = md.digest(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***" + email.substring(Math.max(0, at));
        return email.charAt(0) + "***" + email.substring(at);
    }
}
