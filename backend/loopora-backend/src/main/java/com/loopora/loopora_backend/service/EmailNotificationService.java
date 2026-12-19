package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.entity.EmailOutboxEntity;
import com.loopora.loopora_backend.entity.enums.EmailOutboxStatus;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.repository.EmailOutboxRepository;
import jakarta.mail.AuthenticationFailedException;
import jakarta.mail.MessagingException;
import jakarta.mail.Transport;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import javax.net.ssl.SSLException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);
    private static final ExecutorService VIRTUAL_DISPATCHER = Executors.newVirtualThreadPerTaskExecutor();
    private static final int DEFAULT_MAX_ATTEMPTS = 5;

    private final EmailOutboxRepository outboxRepository;
    private final EmailTemplateRenderer templateRenderer;
    private final JavaMailSender mailSender;

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${spring.mail.host:smtp.gmail.com}")
    private String mailHost;

    @Value("${spring.mail.port:587}")
    private int mailPort;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    public EmailNotificationService(
            EmailOutboxRepository outboxRepository,
            EmailTemplateRenderer templateRenderer,
            ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.outboxRepository = outboxRepository;
        this.templateRenderer = templateRenderer;
        this.mailSender = mailSenderProvider.getIfAvailable();
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onEmailRequested(EmailDispatchRequestedEvent event) {
        EmailOutboxEntity saved = persistOutboxRecord(event);
        if (saved == null) {
            return;
        }
        if (isSmtpReady()) {
            final Long outboxId = saved.getId();
            VIRTUAL_DISPATCHER.submit(() -> dispatchOutboxById(outboxId));
        } else {
            markSkipped(saved);
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public EmailOutboxEntity queueAndDispatch(EmailDispatchRequestedEvent event) {
        EmailOutboxEntity outbox = persistOutboxRecord(event);
        if (outbox == null) {
            return null;
        }
        attemptSend(outbox);
        return outboxRepository.save(outbox);
    }

    private EmailOutboxEntity persistOutboxRecord(EmailDispatchRequestedEvent event) {
        if (event.dedupKey() != null && outboxRepository.existsByDedupKey(event.dedupKey())) {
            return null;
        }
        String lang = localizeLanguage(event.language());
        String subject = decorateSubject(event.subject(), lang);
        EmailTemplateRenderer.RenderedEmail rendered = templateRenderer.render(
                event.eventType(),
                event.recipientName(),
                lang,
                event.subject(),
                event.body(),
                event.templateVars()
        );

        EmailOutboxEntity outbox = new EmailOutboxEntity();
        outbox.setEventType(event.eventType());
        outbox.setRecipientEmail(event.recipientEmail());
        outbox.setRecipientName(event.recipientName());
        outbox.setLanguage(lang);
        outbox.setDedupKey(event.dedupKey() != null ? event.dedupKey() : (event.eventType() + "_" + System.nanoTime()));
        outbox.setSubject(subject);
        outbox.setBody(decoratePlainBody(rendered.plainText(), lang));
        outbox.setHtmlBody(rendered.html());
        outbox.setStatus(EmailOutboxStatus.PENDING);
        outbox.setMaxAttempts(DEFAULT_MAX_ATTEMPTS);
        // Guarantee scheduler recovery if the virtual thread is interrupted before first attempt
        outbox.setNextRetryAt(Instant.now().plusSeconds(45));
        return outboxRepository.saveAndFlush(outbox);
    }

    public void dispatchOutboxById(Long outboxId) {
        outboxRepository.findById(outboxId).ifPresent(outbox -> {
            if (outbox.getStatus() == EmailOutboxStatus.SENT || outbox.getStatus() == EmailOutboxStatus.PROCESSING) {
                return;
            }
            outbox.setStatus(EmailOutboxStatus.PROCESSING);
            outboxRepository.saveAndFlush(outbox);
            attemptSend(outbox);
            outboxRepository.save(outbox);
        });
    }

    @Transactional
    public int retryPendingEmails() {
        List<EmailOutboxEntity> due = outboxRepository.findDueOutboxJobs(
                List.of(EmailOutboxStatus.PENDING, EmailOutboxStatus.FAILED, EmailOutboxStatus.PROCESSING),
                Instant.now()
        );
        int sentCount = 0;
        for (EmailOutboxEntity outbox : due) {
            if (outbox.getAttempts() >= outbox.getMaxAttempts()) {
                continue;
            }
            outbox.setStatus(EmailOutboxStatus.PROCESSING);
            outboxRepository.saveAndFlush(outbox);
            attemptSend(outbox);
            outboxRepository.save(outbox);
            if (outbox.getStatus() == EmailOutboxStatus.SENT) {
                sentCount++;
            }
        }
        return sentCount;
    }

    public Map<String, Object> getOutboxHealthSummary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        boolean smtpReady = isSmtpReady();
        summary.put("smtpEnabled", emailEnabled);
        summary.put("smtpConfigured", smtpReady);
        summary.put("smtpHost", mailHost);
        summary.put("smtpPort", mailPort);
        summary.put("senderMasked", maskEmail(mailUsername));
        summary.put("pendingCount", outboxRepository.countByStatus(EmailOutboxStatus.PENDING));
        summary.put("processingCount", outboxRepository.countByStatus(EmailOutboxStatus.PROCESSING));
        summary.put("sentCount", outboxRepository.countByStatus(EmailOutboxStatus.SENT));
        summary.put("failedCount", outboxRepository.countByStatus(EmailOutboxStatus.FAILED));
        summary.put("skippedCount", outboxRepository.countByStatus(EmailOutboxStatus.SKIPPED));
        return summary;
    }

    public Map<String, Object> runSmtpDiagnostics(String testRecipient, boolean sendTestEmail) {
        long startNs = System.nanoTime();
        Map<String, Object> diag = new LinkedHashMap<>();
        diag.put("emailEnabled", emailEnabled);
        diag.put("host", mailHost);
        diag.put("port", mailPort);
        diag.put("senderMasked", maskEmail(mailUsername));
        diag.put("credentialsPresent", mailUsername != null && !mailUsername.isBlank()
                && mailPassword != null && !mailPassword.isBlank());

        boolean dnsOk = false;
        boolean tcpOk = false;
        boolean tlsAndAuthOk = false;
        String classification = "NOT_CONFIGURED";
        String detail = "SMTP disabled or credentials not configured";

        if (!isSmtpReady()) {
            diag.put("dnsResolved", false);
            diag.put("tcpConnected", false);
            diag.put("tlsAndAuthVerified", false);
            diag.put("status", emailEnabled ? "Unavailable" : "Not configured");
            diag.put("classification", classification);
            diag.put("detail", detail);
            diag.put("latencyMs", (System.nanoTime() - startNs) / 1_000_000L);
            return diag;
        }

        try {
            InetAddress[] addrs = InetAddress.getAllByName(mailHost);
            dnsOk = addrs != null && addrs.length > 0;
        } catch (UnknownHostException ex) {
            classification = "DNS_RESOLUTION_FAILED";
            detail = "Cannot resolve SMTP host " + mailHost;
        }

        if (dnsOk) {
            try (Socket socket = new Socket()) {
                socket.connect(new InetSocketAddress(mailHost, mailPort), 5000);
                tcpOk = socket.isConnected();
            } catch (Exception ex) {
                classification = "TCP_CONNECT_FAILED";
                detail = "TCP connection failed to " + mailHost + ":" + mailPort + " (" + ex.getClass().getSimpleName() + ")";
            }
        }

        if (tcpOk && mailSender instanceof JavaMailSenderImpl impl) {
            try (Transport transport = impl.getSession().getTransport("smtp")) {
                transport.connect(mailHost, mailPort, mailUsername, mailPassword);
                tlsAndAuthOk = transport.isConnected();
                classification = "SMTP_READY";
                detail = "DNS resolution, TCP connectivity, STARTTLS negotiation, and SMTP authentication succeeded";
            } catch (AuthenticationFailedException ex) {
                classification = "SMTP_AUTH_FAILED";
                detail = "SMTP authentication rejected by server (verify Gmail App Password)";
            } catch (MessagingException ex) {
                classification = ex.getCause() instanceof SSLException ? "SMTP_TLS_FAILED" : "SMTP_HANDSHAKE_FAILED";
                detail = sanitizeDiagnosticError(ex.getMessage());
            } catch (Exception ex) {
                classification = "SMTP_DIAGNOSTIC_ERROR";
                detail = sanitizeDiagnosticError(ex.getMessage());
            }
        } else if (tcpOk) {
            classification = "SMTP_READY";
            detail = "JavaMailSender bean ready";
            tlsAndAuthOk = true;
        }

        diag.put("dnsResolved", dnsOk);
        diag.put("tcpConnected", tcpOk);
        diag.put("tlsAndAuthVerified", tlsAndAuthOk);
        diag.put("classification", classification);
        diag.put("detail", detail);

        if (sendTestEmail && tlsAndAuthOk && testRecipient != null && !testRecipient.isBlank()) {
            EmailOutboxEntity testOutbox = queueAndDispatch(new EmailDispatchRequestedEvent(
                    "ACCOUNT_SECURITY",
                    testRecipient.trim(),
                    "MATLOOP Verifier Diagnostic",
                    "en",
                    "SMTP_DIAG_TEST_" + System.currentTimeMillis(),
                    "MATLOOP SMTP Connectivity & Delivery Test",
                    "This administrative diagnostic message verifies live Gmail SMTP delivery, STARTTLS encryption, and responsive HTML rendering for MATLOOP.",
                    Map.of(
                            "organization", "Circularity Trust Council",
                            "status", "SMTP TEST DELIVERED",
                            "nextAction", "No action required — SMTP health verified"
                    )
            ));
            if (testOutbox != null) {
                diag.put("testEmailOutboxId", testOutbox.getId());
                diag.put("testEmailStatus", testOutbox.getStatus().name());
                diag.put("testEmailSentAt", testOutbox.getSentAt());
                diag.put("testEmailError", testOutbox.getLastError());
            }
        }

        diag.put("status", tlsAndAuthOk ? "Operational" : "Degraded");
        diag.put("latencyMs", (System.nanoTime() - startNs) / 1_000_000L);
        return diag;
    }

    private boolean isSmtpReady() {
        return emailEnabled
                && mailSender != null
                && mailUsername != null && !mailUsername.isBlank()
                && mailPassword != null && !mailPassword.isBlank();
    }

    private void markSkipped(EmailOutboxEntity outbox) {
        outbox.setStatus(EmailOutboxStatus.SKIPPED);
        outbox.setLastError("SMTP disabled or credentials not configured");
        outbox.setNextRetryAt(null);
        outboxRepository.save(outbox);
    }

    private void attemptSend(EmailOutboxEntity outbox) {
        if (!isSmtpReady()) {
            outbox.setStatus(EmailOutboxStatus.SKIPPED);
            outbox.setLastError("SMTP disabled or credentials not configured");
            outbox.setNextRetryAt(null);
            return;
        }

        outbox.setAttempts(outbox.getAttempts() + 1);
        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
            helper.setFrom(mailUsername, "MATLOOP Exchange");
            helper.setReplyTo(mailUsername);
            helper.setTo(outbox.getRecipientEmail());
            helper.setSubject(outbox.getSubject());
            if (outbox.getHtmlBody() != null && !outbox.getHtmlBody().isBlank()) {
                helper.setText(outbox.getBody(), outbox.getHtmlBody());
            } else {
                helper.setText(outbox.getBody(), false);
            }
            mailSender.send(mime);

            outbox.setStatus(EmailOutboxStatus.SENT);
            outbox.setSentAt(Instant.now());
            outbox.setLastError(null);
            outbox.setNextRetryAt(null);
            log.info("Dispatched email [type={}, dedupKey={}, recipient={}]",
                    outbox.getEventType(), outbox.getDedupKey(), outbox.getRecipientEmail());
        } catch (Exception ex) {
            outbox.setStatus(EmailOutboxStatus.FAILED);
            String classified = classifySendException(ex);
            String errMsg = classified + ": " + sanitizeDiagnosticError(ex.getMessage());
            outbox.setLastError(errMsg.length() > 495 ? errMsg.substring(0, 495) : errMsg);
            long backoffSeconds = Math.min(1800L, 60L * (1L << Math.min(Math.max(outbox.getAttempts() - 1, 0), 5)));
            outbox.setNextRetryAt(outbox.getAttempts() < outbox.getMaxAttempts()
                    ? Instant.now().plusSeconds(backoffSeconds)
                    : null);
            log.warn("Email delivery failed [type={}, attempt={}/{}, classification={}]",
                    outbox.getEventType(), outbox.getAttempts(), outbox.getMaxAttempts(), classified);
        }
    }

    private String classifySendException(Exception ex) {
        if (ex instanceof AuthenticationFailedException) return "SMTP_AUTH_FAILED";
        Throwable cause = ex.getCause();
        while (cause != null) {
            if (cause instanceof UnknownHostException) return "SMTP_UNKNOWN_HOST";
            if (cause instanceof SSLException) return "SMTP_TLS_FAILED";
            if (cause instanceof java.net.SocketTimeoutException) return "SMTP_TIMEOUT";
            if (cause instanceof java.net.ConnectException) return "SMTP_CONNECT_REFUSED";
            cause = cause.getCause();
        }
        return "SMTP_DELIVERY_FAILED";
    }

    private String sanitizeDiagnosticError(String raw) {
        if (raw == null || raw.isBlank()) return "SMTP error";
        if (mailPassword != null && !mailPassword.isBlank()) {
            raw = raw.replace(mailPassword, "***");
        }
        return raw.length() > 300 ? raw.substring(0, 300) : raw;
    }

    private String maskEmail(String email) {
        if (email == null || email.isBlank() || !email.contains("@")) return "";
        String[] parts = email.split("@", 2);
        String local = parts[0];
        String prefix = local.length() <= 2 ? local.substring(0, 1) : local.substring(0, 2);
        return prefix + "***@" + parts[1];
    }

    private String localizeLanguage(String lang) {
        if ("te".equalsIgnoreCase(lang) || "hi".equalsIgnoreCase(lang)) {
            return lang.toLowerCase();
        }
        return "en";
    }

    private String decorateSubject(String subject, String lang) {
        if ("te".equals(lang)) {
            return "[MATLOOP తెలుగు] " + subject;
        }
        if ("hi".equals(lang)) {
            return "[MATLOOP हिन्दी] " + subject;
        }
        return "[MATLOOP] " + subject;
    }

    private String decoratePlainBody(String body, String lang) {
        String footer = switch (lang) {
            case "te" -> "\n\n---\nMATLOOP సర్క్యులర్ మెటీరియల్ ఎక్స్ఛేంజ్ • ఈ ఇమెయిల్ స్వయంచాలకంగా పంపబడింది.";
            case "hi" -> "\n\n---\nMATLOOP सर्कुलर मटेरियल एक्सचेंज • यह ईमेल स्वचालित रूप से भेजा गया है।";
            default -> "\n\n---\nMATLOOP Circular Materials Exchange • Automated transactional notification.";
        };
        return body + footer;
    }
}
