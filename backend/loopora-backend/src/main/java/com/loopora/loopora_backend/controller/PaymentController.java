package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final SecurityUtils securityUtils;

    public PaymentController(PaymentService paymentService, SecurityUtils securityUtils) {
        this.paymentService = paymentService;
        this.securityUtils = securityUtils;
    }

    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> getConfig() {
        return ResponseEntity.ok(paymentService.getPublicPaymentConfig());
    }

    @PostMapping("/exchanges/{exchangeId}/intent")
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<Map<String, Object>> createExchangeIntent(
            @PathVariable Long exchangeId,
            @RequestBody(required = false) Map<String, Object> body) {
        BigDecimal override = null;
        if (body != null && body.get("amount") != null) {
            override = new BigDecimal(String.valueOf(body.get("amount")));
        }
        return ResponseEntity.ok(paymentService.createExchangePaymentIntent(
                securityUtils.getCurrentUser().getId(), exchangeId, override));
    }

    @PostMapping("/verify/{paymentIntentId}")
    @PreAuthorize("hasAnyRole('BUYER', 'SUPPLIER')")
    public ResponseEntity<Map<String, Object>> verifyIntent(@PathVariable String paymentIntentId) {
        return ResponseEntity.ok(paymentService.verifyPaymentIntentStatus(
                securityUtils.getCurrentUser().getId(), paymentIntentId));
    }

    @GetMapping("/exchanges/{exchangeId}")
    @PreAuthorize("hasAnyRole('BUYER', 'SUPPLIER')")
    public ResponseEntity<List<Map<String, Object>>> getExchangePayments(@PathVariable Long exchangeId) {
        return ResponseEntity.ok(paymentService.getPaymentsForExchange(
                securityUtils.getCurrentUser().getId(), exchangeId));
    }

    @PostMapping("/webhook")
    public ResponseEntity<Map<String, Object>> handleWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "Stripe-Signature", required = false) String signatureHeader) {
        return ResponseEntity.ok(paymentService.handleWebhook(payload, signatureHeader));
    }
}
