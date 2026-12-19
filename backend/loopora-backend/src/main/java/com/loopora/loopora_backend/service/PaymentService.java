package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.entity.Exchange;
import com.loopora.loopora_backend.entity.PaymentTransaction;
import com.loopora.loopora_backend.entity.StripeWebhookEvent;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.entity.enums.NotificationType;
import com.loopora.loopora_backend.entity.enums.PaymentStatus;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.exception.BadRequestException;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.ExchangeRepository;
import com.loopora.loopora_backend.repository.PaymentTransactionRepository;
import com.loopora.loopora_backend.repository.StripeWebhookEventRepository;
import com.stripe.Stripe;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import com.stripe.param.PaymentIntentCreateParams;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PaymentService {

    private final PaymentTransactionRepository paymentRepository;
    private final StripeWebhookEventRepository webhookEventRepository;
    private final ExchangeRepository exchangeRepository;
    private final NotificationService notificationService;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${app.stripe.enabled:false}")
    private boolean stripeEnabled;

    @Value("${app.stripe.secret-key:}")
    private String secretKey;

    @Value("${app.stripe.publishable-key:}")
    private String publishableKey;

    @Value("${app.stripe.currency:INR}")
    private String defaultCurrency;

    @Value("${app.stripe.webhook-secret:}")
    private String webhookSecret;

    public PaymentService(
            PaymentTransactionRepository paymentRepository,
            StripeWebhookEventRepository webhookEventRepository,
            ExchangeRepository exchangeRepository,
            NotificationService notificationService,
            ApplicationEventPublisher eventPublisher) {
        this.paymentRepository = paymentRepository;
        this.webhookEventRepository = webhookEventRepository;
        this.exchangeRepository = exchangeRepository;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
    }

    public Map<String, Object> getPublicPaymentConfig() {
        boolean testKeyReady = stripeEnabled && secretKey != null && secretKey.startsWith("sk_test_");
        Map<String, Object> cfg = new LinkedHashMap<>();
        cfg.put("stripeEnabled", testKeyReady);
        cfg.put("testModeOnly", true);
        cfg.put("publishableKey", testKeyReady && publishableKey != null && publishableKey.startsWith("pk_test_") ? publishableKey : "");
        cfg.put("currency", defaultCurrency);
        cfg.put("webhookConfigured", webhookSecret != null && !webhookSecret.isBlank());
        return cfg;
    }

    @Transactional
    public Map<String, Object> createExchangePaymentIntent(Long userId, Long exchangeId, BigDecimal amountOverride) {
        if (!stripeEnabled || secretKey == null || secretKey.isBlank()) {
            throw new BusinessValidationException("Stripe Test Mode is disabled or unconfigured");
        }
        if (!secretKey.startsWith("sk_test_")) {
            throw new ForbiddenOperationException("Only Stripe TEST MODE keys (sk_test_*) are permitted");
        }

        Exchange exchange = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        if (!exchange.getBuyer().getId().equals(userId)) {
            throw new ForbiddenOperationException("Only the buyer in this exchange can initiate test-mode payment");
        }

        BigDecimal payableAmount = resolveExchangeAmount(exchange, amountOverride);
        if (payableAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessValidationException("No payment amount is required for this free/barter exchange");
        }

        String currency = exchange.getListing().getCurrency() != null
                ? exchange.getListing().getCurrency().toLowerCase()
                : defaultCurrency.toLowerCase();
        long minorUnits = payableAmount.multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValueExact();

        try {
            Stripe.apiKey = secretKey;
            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                    .setAmount(minorUnits)
                    .setCurrency(currency)
                    .setDescription("MATLOOP Test Mode Settlement for Exchange #" + exchangeId)
                    .putMetadata("exchangeId", String.valueOf(exchangeId))
                    .putMetadata("payerId", String.valueOf(userId))
                    .build();
            PaymentIntent intent = PaymentIntent.create(params);

            PaymentTransaction tx = new PaymentTransaction();
            tx.setExchangeId(exchangeId);
            tx.setPayer(exchange.getBuyer());
            tx.setPayee(exchange.getSupplier());
            tx.setAmount(payableAmount);
            tx.setCurrency(currency.toUpperCase());
            tx.setStripePaymentIntentId(intent.getId());
            tx.setStatus(PaymentStatus.REQUIRES_PAYMENT_METHOD);
            tx.setTestMode(true);
            paymentRepository.save(tx);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("transactionId", tx.getId());
            result.put("paymentIntentId", intent.getId());
            result.put("clientSecret", intent.getClientSecret());
            result.put("amount", payableAmount);
            result.put("currency", tx.getCurrency());
            result.put("status", tx.getStatus());
            result.put("testMode", true);
            return result;
        } catch (StripeException ex) {
            throw new BusinessValidationException("Stripe Test Mode error: " + ex.getMessage());
        }
    }

    @Transactional
    public Map<String, Object> verifyPaymentIntentStatus(Long userId, String paymentIntentId) {
        if (!stripeEnabled || secretKey == null || !secretKey.startsWith("sk_test_")) {
            throw new BusinessValidationException("Stripe Test Mode is disabled or unconfigured");
        }
        PaymentTransaction tx = paymentRepository.findByStripePaymentIntentId(paymentIntentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment transaction not found"));
        if (!tx.getPayer().getId().equals(userId) && !tx.getPayee().getId().equals(userId)) {
            throw new ForbiddenOperationException("Unauthorized payment verification request");
        }

        try {
            Stripe.apiKey = secretKey;
            PaymentIntent intent = PaymentIntent.retrieve(paymentIntentId);
            updateTransactionFromStripeStatus(tx, intent.getStatus(), null);
            paymentRepository.save(tx);
            return Map.of(
                    "paymentIntentId", tx.getStripePaymentIntentId(),
                    "status", tx.getStatus(),
                    "amount", tx.getAmount(),
                    "currency", tx.getCurrency(),
                    "testMode", true
            );
        } catch (StripeException ex) {
            throw new BusinessValidationException("Could not verify PaymentIntent with Stripe: " + ex.getMessage());
        }
    }

    @Transactional
    public Map<String, Object> handleWebhook(String payload, String signatureHeader) {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            throw new BusinessValidationException(
                    "STRIPE_WEBHOOK_SECRET is not configured; unverified webhook processing is safely disabled");
        }
        if (signatureHeader == null || signatureHeader.isBlank()) {
            throw new BadRequestException("Missing Stripe-Signature header");
        }

        Event event;
        try {
            event = Webhook.constructEvent(payload, signatureHeader, webhookSecret);
        } catch (SignatureVerificationException ex) {
            throw new BadRequestException("Invalid Stripe webhook signature");
        }

        if (webhookEventRepository.existsByEventId(event.getId())) {
            return Map.of("received", true, "duplicate", true, "eventId", event.getId());
        }

        StripeWebhookEvent record = new StripeWebhookEvent();
        record.setEventId(event.getId());
        record.setEventType(event.getType());
        webhookEventRepository.save(record);

        applyWebhookEvent(event);
        return Map.of("received", true, "duplicate", false, "eventId", event.getId(), "eventType", event.getType());
    }

    /**
     * Package-accessible webhook event handler to support signature-verified test fixtures cleanly.
     */
    @Transactional
    public void processVerifiedEventForTest(String eventId, String eventType, String paymentIntentId, String failureReason) {
        if (webhookEventRepository.existsByEventId(eventId)) {
            return;
        }
        StripeWebhookEvent record = new StripeWebhookEvent();
        record.setEventId(eventId);
        record.setEventType(eventType);
        webhookEventRepository.save(record);

        paymentRepository.findByStripePaymentIntentId(paymentIntentId).ifPresent(tx -> {
            switch (eventType) {
                case "payment_intent.succeeded" -> updateTransactionFromStripeStatus(tx, "succeeded", null);
                case "payment_intent.payment_failed" -> updateTransactionFromStripeStatus(tx, "payment_failed", failureReason);
                case "charge.refunded" -> {
                    tx.setStatus(PaymentStatus.REFUNDED);
                    tx.setRefundedAt(Instant.now());
                }
                default -> {}
            }
            paymentRepository.save(tx);
        });
    }

    private void applyWebhookEvent(Event event) {
        event.getDataObjectDeserializer().getObject().ifPresent(stripeObject -> {
            if (stripeObject instanceof PaymentIntent pi) {
                paymentRepository.findByStripePaymentIntentId(pi.getId()).ifPresent(tx -> {
                    String failMsg = pi.getLastPaymentError() != null ? pi.getLastPaymentError().getMessage() : null;
                    updateTransactionFromStripeStatus(tx, pi.getStatus(), failMsg);
                    paymentRepository.save(tx);
                });
            }
        });
    }

    private void updateTransactionFromStripeStatus(PaymentTransaction tx, String stripeStatus, String failureReason) {
        PaymentStatus previous = tx.getStatus();
        if ("succeeded".equals(stripeStatus)) {
            tx.setStatus(PaymentStatus.SUCCEEDED);
            tx.setPaidAt(Instant.now());
            tx.setFailureReason(null);
            if (previous != PaymentStatus.SUCCEEDED) {
                dispatchPaymentNotificationAndEmail(tx, true, null);
            }
        } else if ("processing".equals(stripeStatus)) {
            tx.setStatus(PaymentStatus.PROCESSING);
        } else if ("canceled".equals(stripeStatus)) {
            tx.setStatus(PaymentStatus.CANCELED);
        } else if ("payment_failed".equals(stripeStatus) || "requires_payment_method".equals(stripeStatus)) {
            PaymentStatus nextStatus = failureReason != null ? PaymentStatus.FAILED : PaymentStatus.REQUIRES_PAYMENT_METHOD;
            tx.setStatus(nextStatus);
            tx.setFailureReason(failureReason);
            if (nextStatus == PaymentStatus.FAILED && previous != PaymentStatus.FAILED) {
                dispatchPaymentNotificationAndEmail(tx, false, failureReason);
            }
        }
    }

    private void dispatchPaymentNotificationAndEmail(PaymentTransaction tx, boolean succeeded, String failureReason) {
        Long exchangeId = tx.getExchangeId();
        Exchange ex = exchangeId != null ? exchangeRepository.findById(exchangeId).orElse(null) : null;
        if (ex == null) return;
        String eventType = succeeded ? "PAYMENT_CONFIRMED" : "PAYMENT_FAILED";
        String title = succeeded
                ? "Payment succeeded for Exchange #" + ex.getId()
                : "Payment failed for Exchange #" + ex.getId();
        String msg = succeeded
                ? "Stripe Test Mode payment (" + tx.getAmount() + " " + tx.getCurrency() + ") succeeded for " + ex.getListing().getTitle() + "."
                : "Payment (" + tx.getAmount() + " " + tx.getCurrency() + ") did not complete: " + (failureReason != null ? failureReason : "Requires new payment method");

        for (User recipient : List.of(ex.getBuyer(), ex.getSupplier())) {
            notificationService.notifyUser(
                    recipient,
                    title,
                    msg,
                    NotificationType.PAYMENT,
                    "EXCHANGE",
                    ex.getId(),
                    "/exchanges?exchangeId=" + ex.getId(),
                    "PAYMENT_" + tx.getId() + "_" + eventType + "_" + recipient.getId()
            );
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    eventType,
                    recipient.getEmail(),
                    recipient.getName(),
                    recipient.getPreferredLanguage(),
                    "PAYMENT_EMAIL_" + tx.getId() + "_" + eventType + "_" + recipient.getId(),
                    "MATLOOP " + title,
                    "Hello " + recipient.getName() + ",\n\n" + msg,
                    Map.ofEntries(
                            Map.entry("exchangeId", String.valueOf(ex.getId())),
                            Map.entry("materialTitle", ex.getListing().getTitle()),
                            Map.entry("quantity", ex.getAgreedQty() + " " + ex.getListing().getUnit()),
                            Map.entry("price", tx.getAmount() + " " + tx.getCurrency()),
                            Map.entry("supplierOrg", ex.getSupplier().getName()),
                            Map.entry("buyerOrg", ex.getBuyer().getName()),
                            Map.entry("status", succeeded ? "PAID (TEST MODE)" : "PAYMENT FAILED")
                    )
            ));
        }
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPaymentsForExchange(Long userId, Long exchangeId) {
        Exchange ex = exchangeRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
        if (!ex.getBuyer().getId().equals(userId) && !ex.getSupplier().getId().equals(userId)) {
            throw new ForbiddenOperationException("Unauthorized payment view");
        }
        return paymentRepository.findByExchangeIdOrderByCreatedAtDesc(exchangeId).stream()
                .map(tx -> Map.<String, Object>of(
                        "id", tx.getId(),
                        "paymentIntentId", tx.getStripePaymentIntentId(),
                        "amount", tx.getAmount(),
                        "currency", tx.getCurrency(),
                        "status", tx.getStatus(),
                        "testMode", tx.isTestMode(),
                        "createdAt", tx.getCreatedAt()
                ))
                .toList();
    }

    private BigDecimal resolveExchangeAmount(Exchange exchange, BigDecimal override) {
        if (override != null && override.compareTo(BigDecimal.ZERO) > 0) {
            return override;
        }
        if (exchange.getRequest().getQuotedPrice() != null
                && exchange.getRequest().getQuotedPrice().compareTo(BigDecimal.ZERO) > 0) {
            return exchange.getRequest().getQuotedPrice();
        }
        if (exchange.getListing().getUnitPrice() != null
                && exchange.getListing().getUnitPrice().compareTo(BigDecimal.ZERO) > 0) {
            return exchange.getListing().getUnitPrice().multiply(exchange.getAgreedQty());
        }
        return BigDecimal.ZERO;
    }
}
