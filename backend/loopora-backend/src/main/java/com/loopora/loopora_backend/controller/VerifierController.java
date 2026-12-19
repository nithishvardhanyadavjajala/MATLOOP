package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.response.AuditLogResponse;
import com.loopora.loopora_backend.dto.response.ExchangeVerificationResponse;
import com.loopora.loopora_backend.dto.response.ListingFlagResponse;
import com.loopora.loopora_backend.dto.response.PagedResponse;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.entity.enums.DirectExchangeStatus;
import com.loopora.loopora_backend.entity.enums.ExchangeStatus;
import com.loopora.loopora_backend.entity.enums.FlagStatus;
import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.repository.DirectExchangeRepository;
import com.loopora.loopora_backend.repository.ExchangeRepository;
import com.loopora.loopora_backend.repository.ListingFlagRepository;
import com.loopora.loopora_backend.repository.StoredFileRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.service.AuditLogService;
import com.loopora.loopora_backend.service.EmailNotificationService;
import com.loopora.loopora_backend.service.ModerationAndVerificationService;
import com.loopora.loopora_backend.service.PlatformSchedulerService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/verifier")
@PreAuthorize("hasRole('NETWORK_VERIFIER')")
public class VerifierController {

    private final ModerationAndVerificationService moderationService;
    private final UserRepository userRepository;
    private final ListingFlagRepository flagRepository;
    private final ExchangeRepository exchangeRepository;
    private final DirectExchangeRepository directExchangeRepository;
    private final StoredFileRepository storedFileRepository;
    private final EmailNotificationService emailNotificationService;
    private final AuditLogService auditLogService;
    private final PlatformSchedulerService schedulerService;
    private final SecurityUtils securityUtils;

    @PersistenceContext
    private EntityManager entityManager;

    @Value("${app.timezone:Asia/Kolkata}")
    private String timezone;

    @Value("${app.scheduler.enabled:true}")
    private boolean schedulerEnabled;

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${app.stripe.enabled:false}")
    private boolean stripeEnabled;

    @Value("${app.stripe.secret-key:}")
    private String stripeSecretKey;

    @Value("${app.stripe.webhook-secret:}")
    private String stripeWebhookSecret;

    @Value("${app.map.provider:openstreetmap}")
    private String mapProvider;

    public VerifierController(
            ModerationAndVerificationService moderationService,
            UserRepository userRepository,
            ListingFlagRepository flagRepository,
            ExchangeRepository exchangeRepository,
            DirectExchangeRepository directExchangeRepository,
            StoredFileRepository storedFileRepository,
            EmailNotificationService emailNotificationService,
            AuditLogService auditLogService,
            PlatformSchedulerService schedulerService,
            SecurityUtils securityUtils) {
        this.moderationService = moderationService;
        this.userRepository = userRepository;
        this.flagRepository = flagRepository;
        this.exchangeRepository = exchangeRepository;
        this.directExchangeRepository = directExchangeRepository;
        this.storedFileRepository = storedFileRepository;
        this.emailNotificationService = emailNotificationService;
        this.auditLogService = auditLogService;
        this.schedulerService = schedulerService;
        this.securityUtils = securityUtils;
    }

    @PostMapping("/exchanges/{id}/intimate")
    public ResponseEntity<?> intimateSupplier(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String message = body != null ? body.get("message") : null;
        String requestedResolution = body != null ? body.get("requestedResolution") : null;
        return ResponseEntity.ok(moderationService.intimateSupplierOnDispute(
                securityUtils.getCurrentUser().getId(), id, message, requestedResolution));
    }

    @PostMapping("/exchanges/{id}/management-refund")
    public ResponseEntity<?> issueManagementRefund(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String notes = body != null ? body.get("notes") : null;
        return ResponseEntity.ok(moderationService.issueManagementRefund(
                securityUtils.getCurrentUser().getId(), id, notes));
    }

    @PostMapping("/disputes/run-sla")
    public ResponseEntity<Map<String, Object>> runDisputeSla() {
        int count = schedulerService.processDisputeEscalations(Instant.now());
        return ResponseEntity.ok(Map.of("escalatedCount", count, "checkedAt", Instant.now()));
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> getSystemHealth(
            @RequestParam(defaultValue = "false") boolean probeSmtp) {
        boolean dbHealthy = false;
        try {
            Object result = entityManager.createNativeQuery("SELECT 1").getSingleResult();
            dbHealthy = result != null;
        } catch (Exception ignored) {
            dbHealthy = false;
        }

        boolean storageHealthy = false;
        long storedFilesCount = 0;
        try {
            storedFilesCount = storedFileRepository.count();
            storageHealthy = true;
        } catch (Exception ignored) {
            storageHealthy = false;
        }

        Map<String, Object> outbox = emailNotificationService.getOutboxHealthSummary();
        boolean smtpConfigured = Boolean.TRUE.equals(outbox.get("smtpConfigured"));
        long failedEmails = ((Number) outbox.getOrDefault("failedCount", 0L)).longValue();

        String smtpStatus;
        Map<String, Object> smtpDiag = null;
        if (!smtpConfigured) {
            smtpStatus = "Not configured";
        } else if (probeSmtp) {
            smtpDiag = emailNotificationService.runSmtpDiagnostics(null, false);
            smtpStatus = String.valueOf(smtpDiag.getOrDefault("status", "Degraded"));
        } else {
            smtpStatus = failedEmails > 0 ? "Degraded" : "Operational";
        }

        String stripeStatus;
        if (!stripeEnabled) {
            stripeStatus = "Not configured";
        } else if (stripeSecretKey != null && stripeSecretKey.startsWith("sk_test_")) {
            stripeStatus = (stripeWebhookSecret != null && !stripeWebhookSecret.isBlank())
                    ? "Operational (Test Mode)"
                    : "Degraded (Webhook secret unset)";
        } else {
            stripeStatus = "Unavailable";
        }

        String overallStatus = !dbHealthy || !storageHealthy
                ? "Unavailable"
                : ("Degraded".equals(smtpStatus) || "Unavailable".equals(smtpStatus))
                        ? "Degraded"
                        : "Operational";

        Map<String, Object> subsystems = new LinkedHashMap<>();
        subsystems.put("backendApi", "Operational");
        subsystems.put("database", dbHealthy ? "Operational" : "Unavailable");
        subsystems.put("authentication", dbHealthy ? "Operational" : "Degraded");
        subsystems.put("smtp", smtpStatus);
        subsystems.put("scheduler", schedulerEnabled ? "Operational" : "Not configured");
        subsystems.put("storage", storageHealthy ? "Operational" : "Unavailable");
        subsystems.put("payments", stripeStatus);

        Map<String, Object> health = new LinkedHashMap<>();
        health.put("status", !dbHealthy ? "DOWN" : ("Operational".equals(overallStatus) ? "UP" : "DEGRADED"));
        health.put("overallHealth", overallStatus);
        health.put("subsystems", subsystems);
        health.put("timestampUtc", Instant.now());
        health.put("displayTimezone", timezone);
        health.put("databaseConnected", dbHealthy);
        health.put("schedulerEnabled", schedulerEnabled);
        health.put("emailEnabled", emailEnabled);
        health.put("emailOutbox", outbox);
        if (smtpDiag != null) {
            health.put("smtpDiagnostics", smtpDiag);
        }
        health.put("storageHealthy", storageHealthy);
        health.put("storedFilesCount", storedFilesCount);
        health.put("stripeTestModeEnabled", stripeEnabled);
        health.put("stripeWebhookConfigured", stripeWebhookSecret != null && !stripeWebhookSecret.isBlank());
        health.put("mapProvider", mapProvider);
        health.put("activeAccounts", userRepository.count());
        health.put("openFlags", flagRepository.countByStatus(FlagStatus.OPEN));
        health.put("pendingVerifications",
                exchangeRepository.countByStatus(ExchangeStatus.COMPLETED)
                        + exchangeRepository.countByStatus(ExchangeStatus.DISPUTED));
        health.put("pendingDirectVerifications",
                directExchangeRepository.countByStatus(DirectExchangeStatus.COMPLETED)
                        + directExchangeRepository.countByStatus(DirectExchangeStatus.DISPUTED));
        return ResponseEntity.ok(health);
    }

    @PostMapping("/email/test")
    public ResponseEntity<Map<String, Object>> testSmtpDelivery(
            @RequestBody(required = false) Map<String, String> payload) {
        Long currentId = securityUtils.getCurrentUser().getId();
        User verifier = userRepository.findById(currentId).orElse(null);
        String recipient = (payload != null && payload.get("recipientEmail") != null && !payload.get("recipientEmail").isBlank())
                ? payload.get("recipientEmail").trim()
                : (verifier != null ? verifier.getEmail() : null);

        Map<String, Object> diagnostics = emailNotificationService.runSmtpDiagnostics(recipient, true);
        auditLogService.record(
                verifier,
                "SMTP_DIAGNOSTIC_TEST",
                "SYSTEM",
                null,
                "SMTP-TEST",
                null,
                String.valueOf(diagnostics.getOrDefault("classification", "UNKNOWN")),
                "Admin SMTP diagnostic test to " + (recipient != null ? recipient : "none")
        );
        return ResponseEntity.ok(diagnostics);
    }

    @GetMapping("/audit-history")
    public ResponseEntity<Map<String, Object>> getAuditHistory(
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String resourceType,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        PagedResponse<AuditLogResponse> logs = auditLogService.search(
                action, resourceType, search, startDate, endDate, page, size);
        List<ExchangeVerificationResponse> verifications = moderationService.getAllVerifications();
        List<ListingFlagResponse> flags = moderationService.getFlags(null, UserRole.NETWORK_VERIFIER, null);

        Map<String, Object> audit = new LinkedHashMap<>();
        audit.put("logs", logs);
        audit.put("verifications", verifications);
        audit.put("flags", flags);
        audit.put("generatedAt", Instant.now());
        return ResponseEntity.ok(audit);
    }
}
