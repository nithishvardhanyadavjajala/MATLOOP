package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.UpdateDeliveryTrackingDto;
import com.loopora.loopora_backend.dto.request.VerifyDeliveryOtpDto;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.security.UserPrincipal;
import com.loopora.loopora_backend.service.DeliveryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/exchanges/{exchangeId}")
public class DeliveryController {

    private final DeliveryService deliveryService;
    private final SecurityUtils securityUtils;

    public DeliveryController(DeliveryService deliveryService, SecurityUtils securityUtils) {
        this.deliveryService = deliveryService;
        this.securityUtils = securityUtils;
    }

    @GetMapping("/tracking")
    public ResponseEntity<Map<String, Object>> getTracking(@PathVariable Long exchangeId) {
        UserPrincipal current = securityUtils.getCurrentUser();
        return ResponseEntity.ok(deliveryService.getTrackingSummary(current.getId(), current.getRole(), exchangeId));
    }

    @PostMapping("/tracking")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<Map<String, Object>> updateTracking(
            @PathVariable Long exchangeId,
            @Valid @RequestBody UpdateDeliveryTrackingDto dto) {
        return ResponseEntity.ok(deliveryService.updateTracking(securityUtils.getCurrentUser().getId(), exchangeId, dto));
    }

    @PostMapping("/tracking/rollback")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<Map<String, Object>> rollbackTracking(
            @PathVariable Long exchangeId,
            @RequestBody(required = false) Map<String, String> body) {
        String notes = body != null ? body.get("notes") : null;
        return ResponseEntity.ok(deliveryService.rollbackTracking(securityUtils.getCurrentUser().getId(), exchangeId, notes));
    }

    @PostMapping("/otp/generate")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<Map<String, Object>> generateOtp(@PathVariable Long exchangeId) {
        return ResponseEntity.ok(deliveryService.requestDeliveryOtp(securityUtils.getCurrentUser().getId(), exchangeId));
    }

    @PostMapping("/otp/verify")
    @PreAuthorize("hasRole('SUPPLIER')")
    public ResponseEntity<Map<String, Object>> verifyOtp(
            @PathVariable Long exchangeId,
            @Valid @RequestBody VerifyDeliveryOtpDto dto) {
        return ResponseEntity.ok(deliveryService.verifyDeliveryOtp(
                securityUtils.getCurrentUser().getId(), exchangeId, dto.otp()));
    }
}
