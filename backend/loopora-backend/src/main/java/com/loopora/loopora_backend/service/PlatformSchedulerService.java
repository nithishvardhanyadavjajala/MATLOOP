package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.entity.Exchange;
import com.loopora.loopora_backend.entity.Material;
import com.loopora.loopora_backend.entity.ScheduledJobRecord;
import com.loopora.loopora_backend.entity.enums.ExchangeStatus;
import com.loopora.loopora_backend.entity.enums.MaterialStatus;
import com.loopora.loopora_backend.entity.enums.NotificationType;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.repository.ExchangeRepository;
import com.loopora.loopora_backend.repository.MaterialRepository;
import com.loopora.loopora_backend.repository.ScheduledJobRecordRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.List;
import java.util.Map;

/**
 * Database-backed persistent scheduler running UTC comparisons while rendering
 * display reminders in the configured display timezone (default Asia/Kolkata).
 * All job actions use unique job keys in scheduled_jobs so duplicate execution
 * or application restarts never re-trigger completed reminders or OTPs.
 */
@Service
public class PlatformSchedulerService {

    private static final Logger log = LoggerFactory.getLogger(PlatformSchedulerService.class);

    private final MaterialRepository materialRepository;
    private final ExchangeRepository exchangeRepository;
    private final ScheduledJobRecordRepository jobRepository;
    private final DeliveryService deliveryService;
    private final NotificationService notificationService;
    private final EmailNotificationService emailNotificationService;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${app.scheduler.enabled:true}")
    private boolean schedulerEnabled;

    @Value("${app.timezone:Asia/Kolkata}")
    private String displayTimezone;

    @Value("${app.delivery-otp.generation-hours-before:24}")
    private int otpLeadHours;

    public PlatformSchedulerService(
            MaterialRepository materialRepository,
            ExchangeRepository exchangeRepository,
            ScheduledJobRecordRepository jobRepository,
            DeliveryService deliveryService,
            NotificationService notificationService,
            EmailNotificationService emailNotificationService,
            ApplicationEventPublisher eventPublisher) {
        this.materialRepository = materialRepository;
        this.exchangeRepository = exchangeRepository;
        this.jobRepository = jobRepository;
        this.deliveryService = deliveryService;
        this.notificationService = notificationService;
        this.emailNotificationService = emailNotificationService;
        this.eventPublisher = eventPublisher;
    }

    @Scheduled(fixedDelayString = "${app.scheduler.poll-ms:60000}")
    public void scheduledTick() {
        if (!schedulerEnabled) {
            return;
        }
        runMaintenanceCycle();
    }

    @Transactional
    public void runMaintenanceCycle() {
        Instant nowUtc = Instant.now();
        ZoneId displayZone = resolveZone();
        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);

        enforceListingAvailability(todayUtc, nowUtc);
        processScheduledExchanges(nowUtc, displayZone);
        emailNotificationService.retryPendingEmails();
    }

    @Transactional
    public int enforceListingAvailability(LocalDate todayUtc, Instant nowUtc) {
        int expiredCount = 0;
        List<Material> listings = materialRepository.findAll();
        for (Material m : listings) {
            if (m.getAvailabilityEnd() != null && todayUtc.isAfter(m.getAvailabilityEnd())
                    && (m.getStatus() == MaterialStatus.ACTIVE || m.getStatus() == MaterialStatus.PARTIALLY_RESERVED)) {
                String jobKey = "LISTING_EXPIRY_" + m.getId() + "_" + m.getAvailabilityEnd();
                if (!jobRepository.existsByJobKey(jobKey)) {
                    // Only close listing to new reservations; never cancel existing accepted exchanges
                    if (m.getReservedQuantity().signum() == 0) {
                        m.setStatus(MaterialStatus.ARCHIVED);
                        materialRepository.save(m);
                    }
                    recordJob(jobKey, "LISTING_EXPIRY", "MATERIAL", m.getId(), nowUtc);
                    notificationService.notifyUser(
                            m.getSupplier(),
                            "Listing availability ended",
                            "Availability window ended for \"" + m.getTitle() + "\". New reservations are paused while existing exchanges remain protected.",
                            NotificationType.LISTING,
                            "MATERIAL",
                            m.getId(),
                            "/listings/manage",
                            jobKey + "_NOTIF"
                    );
                    eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                            "LISTING_EXPIRED",
                            m.getSupplier().getEmail(),
                            m.getSupplier().getName(),
                            m.getSupplier().getPreferredLanguage(),
                            jobKey + "_EMAIL",
                            "Listing Availability Window Ended: " + m.getTitle(),
                            "Availability window ended for \"" + m.getTitle() + "\". Existing committed exchanges remain unaffected.",
                            Map.of("listingId", String.valueOf(m.getId()), "materialTitle", m.getTitle(), "status", m.getStatus().name())
                    ));
                    expiredCount++;
                }
            }
            if (m.getAvailabilityStart() != null && !todayUtc.isBefore(m.getAvailabilityStart())
                    && m.getStatus() == MaterialStatus.ACTIVE) {
                String startKey = "LISTING_START_" + m.getId() + "_" + m.getAvailabilityStart();
                if (!jobRepository.existsByJobKey(startKey)) {
                    recordJob(startKey, "LISTING_START", "MATERIAL", m.getId(), nowUtc);
                }
            }
        }
        return expiredCount;
    }

    @Transactional
    public void processScheduledExchanges(Instant nowUtc, ZoneId displayZone) {
        List<Exchange> allExchanges = exchangeRepository.findAll();
        LocalDateTime nowDisplay = LocalDateTime.ofInstant(nowUtc, displayZone);

        for (Exchange ex : allExchanges) {
            if (ex.getStatus() == ExchangeStatus.SCHEDULED && ex.getPickupSlot() != null) {
                LocalDateTime slot = ex.getPickupSlot();
                LocalDateTime otpWindowStart = slot.minusHours(Math.max(1, otpLeadHours));

                // 1. Generate 24h Delivery OTP once per schedule version
                if (!nowDisplay.isBefore(otpWindowStart) && nowDisplay.isBefore(slot.plusHours(6))) {
                    String otpJobKey = "OTP_GEN_EX_" + ex.getId() + "_v" + ex.getScheduleVersion();
                    if (!jobRepository.existsByJobKey(otpJobKey)) {
                        try {
                            deliveryService.generateScheduledOtpIfEligible(ex);
                            recordJob(otpJobKey, "DELIVERY_OTP_GENERATION", "EXCHANGE", ex.getId(), nowUtc);
                        } catch (Exception e) {
                            log.warn("OTP generation job skipped for exchange {}: {}", ex.getId(), e.getMessage());
                        }
                    }
                }

                // 2. Collection & delivery reminder 24h before
                if (!nowDisplay.isBefore(slot.minusHours(24)) && nowDisplay.isBefore(slot)) {
                    String remKey = "COLL_REM_EX_" + ex.getId() + "_v" + ex.getScheduleVersion();
                    if (!jobRepository.existsByJobKey(remKey)) {
                        String msg = "Reminder (" + displayZone + "): Exchange #" + ex.getId()
                                + " (" + ex.getListing().getTitle() + ") is scheduled for " + slot + " at " + ex.getCollectionLocation();
                        notificationService.notifyUser(ex.getSupplier(), "Upcoming collection reminder", msg,
                                NotificationType.DELIVERY, "EXCHANGE", ex.getId(), "/exchanges?exchangeId=" + ex.getId(), remKey + "_SUP");
                        notificationService.notifyUser(ex.getBuyer(), "Upcoming pickup reminder", msg,
                                NotificationType.DELIVERY, "EXCHANGE", ex.getId(), "/exchanges?exchangeId=" + ex.getId(), remKey + "_BUY");
                        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                                "COLLECTION_REMINDER", ex.getBuyer().getEmail(), ex.getBuyer().getName(),
                                ex.getBuyer().getPreferredLanguage(), remKey + "_EMAIL_BUY",
                                "Upcoming Pickup Reminder: Exchange #" + ex.getId(), msg,
                                Map.of("exchangeId", String.valueOf(ex.getId()), "schedule", slot.toString())
                        ));
                        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                                "COLLECTION_REMINDER", ex.getSupplier().getEmail(), ex.getSupplier().getName(),
                                ex.getSupplier().getPreferredLanguage(), remKey + "_EMAIL_SUP",
                                "Upcoming Handover Reminder: Exchange #" + ex.getId(), msg,
                                Map.of("exchangeId", String.valueOf(ex.getId()), "schedule", slot.toString())
                        ));
                        recordJob(remKey, "COLLECTION_REMINDER", "EXCHANGE", ex.getId(), nowUtc);
                    }
                }

                // 3. Overdue delivery detection (> 2h past scheduled slot)
                if (nowDisplay.isAfter(slot.plusHours(2))) {
                    String overdueKey = "OVERDUE_EX_" + ex.getId() + "_v" + ex.getScheduleVersion();
                    if (!jobRepository.existsByJobKey(overdueKey)) {
                        String msg = "Exchange #" + ex.getId() + " scheduled slot (" + slot + ") has passed without handover completion. Please confirm handover or reschedule.";
                        notificationService.notifyUser(ex.getSupplier(), "Overdue handover alert", msg,
                                NotificationType.DELIVERY, "EXCHANGE", ex.getId(), "/exchanges?exchangeId=" + ex.getId(), overdueKey + "_SUP");
                        notificationService.notifyUser(ex.getBuyer(), "Overdue pickup alert", msg,
                                NotificationType.DELIVERY, "EXCHANGE", ex.getId(), "/exchanges?exchangeId=" + ex.getId(), overdueKey + "_BUY");
                        for (var party : List.of(ex.getSupplier(), ex.getBuyer())) {
                            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                                    "OVERDUE_DELIVERY", party.getEmail(), party.getName(),
                                    party.getPreferredLanguage(), overdueKey + "_EMAIL_" + party.getId(),
                                    "Overdue Delivery Alert: Exchange #" + ex.getId(), msg,
                                    Map.of("exchangeId", String.valueOf(ex.getId()), "status", "OVERDUE")
                            ));
                        }
                        recordJob(overdueKey, "OVERDUE_DELIVERY", "EXCHANGE", ex.getId(), nowUtc);
                    }
                }
            }

            // 4. Completion reminder for partial confirmation older than 24h
            if ((ex.getStatus() == ExchangeStatus.SUPPLIER_HANDED_OVER || ex.getStatus() == ExchangeStatus.BUYER_COLLECTED)
                    && ex.getUpdatedAt().isBefore(nowUtc.minus(Duration.ofHours(24)))) {
                String compKey = "COMP_REM_EX_" + ex.getId() + "_" + ex.getStatus();
                if (!jobRepository.existsByJobKey(compKey)) {
                    var pendingUser = ex.getStatus() == ExchangeStatus.SUPPLIER_HANDED_OVER ? ex.getBuyer() : ex.getSupplier();
                    String compMsg = "Partner confirmed Exchange #" + ex.getId() + ". Please confirm quantity to complete the exchange.";
                    notificationService.notifyUser(
                            pendingUser,
                            "Action needed: confirm exchange handover",
                            compMsg,
                            NotificationType.HANDOVER_CONFIRMED,
                            "EXCHANGE",
                            ex.getId(),
                            "/exchanges?exchangeId=" + ex.getId(),
                            compKey + "_NOTIF"
                    );
                    eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                            "HANDOVER_REMINDER", pendingUser.getEmail(), pendingUser.getName(),
                            pendingUser.getPreferredLanguage(), compKey + "_EMAIL",
                            "Action Required: Complete Handover for Exchange #" + ex.getId(), compMsg,
                            Map.of("exchangeId", String.valueOf(ex.getId()), "status", ex.getStatus().name())
                    ));
                    recordJob(compKey, "COMPLETION_REMINDER", "EXCHANGE", ex.getId(), nowUtc);
                }
            }
        }
    }

    private void recordJob(String key, String type, String refType, Long refId, Instant nowUtc) {
        ScheduledJobRecord job = new ScheduledJobRecord();
        job.setJobKey(key);
        job.setJobType(type);
        job.setReferenceType(refType);
        job.setReferenceId(refId);
        job.setScheduledForUtc(nowUtc);
        job.setExecutedAt(nowUtc);
        job.setStatus("COMPLETED");
        jobRepository.save(job);
    }

    private ZoneId resolveZone() {
        try {
            return ZoneId.of(displayTimezone);
        } catch (Exception ex) {
            return ZoneId.of("Asia/Kolkata");
        }
    }
}
