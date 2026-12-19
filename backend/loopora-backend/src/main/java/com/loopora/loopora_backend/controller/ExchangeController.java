package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.DisputeExchangeDto;
import com.loopora.loopora_backend.dto.request.HandoverConfirmDto;
import com.loopora.loopora_backend.dto.request.ScheduleExchangeDto;
import com.loopora.loopora_backend.dto.request.VerifyExchangeDto;
import com.loopora.loopora_backend.dto.response.ExchangeResponse;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.security.UserPrincipal;
import com.loopora.loopora_backend.service.ExchangeService;
import com.loopora.loopora_backend.service.FileStorageService;
import com.loopora.loopora_backend.service.ModerationAndVerificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/exchanges")
public class ExchangeController {

    private final ExchangeService exchangeService;
    private final ModerationAndVerificationService verificationService;
    private final FileStorageService fileStorageService;
    private final SecurityUtils securityUtils;

    public ExchangeController(
            ExchangeService exchangeService,
            ModerationAndVerificationService verificationService,
            FileStorageService fileStorageService,
            SecurityUtils securityUtils) {
        this.exchangeService = exchangeService;
        this.verificationService = verificationService;
        this.fileStorageService = fileStorageService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    public ResponseEntity<List<ExchangeResponse>> getExchanges() {
        UserPrincipal current = securityUtils.getCurrentUser();
        return ResponseEntity.ok(exchangeService.getExchangesForUser(current.getId(), current.getRole()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ExchangeResponse> getExchangeById(@PathVariable Long id) {
        UserPrincipal current = securityUtils.getCurrentUser();
        return ResponseEntity.ok(exchangeService.getExchangeById(current.getId(), current.getRole(), id));
    }

    @PostMapping("/{id}/schedule")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<ExchangeResponse> scheduleCollection(
            @PathVariable Long id,
            @Valid @RequestBody ScheduleExchangeDto dto) {
        return ResponseEntity.ok(exchangeService.scheduleCollection(securityUtils.getCurrentUser().getId(), id, dto));
    }

    @PostMapping("/{id}/handover")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<ExchangeResponse> confirmHandover(
            @PathVariable Long id,
            @Valid @RequestBody HandoverConfirmDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(exchangeService.confirmHandover(securityUtils.getCurrentUser().getId(), id, dto));
    }

    @PostMapping(value = "/{id}/proof-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<Map<String, String>> uploadProofFile(@PathVariable Long id, @RequestPart("file") MultipartFile file) {
        UserPrincipal current = securityUtils.getCurrentUser();
        // Verify access first
        exchangeService.getExchangeById(current.getId(), current.getRole(), id);
        FileStorageService.StoredFile stored = fileStorageService.storeProof(file, current.getId(), id);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("proofUrl", stored.url()));
    }

    @PostMapping("/{id}/dispute")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<ExchangeResponse> raiseDispute(
            @PathVariable Long id,
            @Valid @RequestBody DisputeExchangeDto dto) {
        return ResponseEntity.ok(exchangeService.raiseDispute(securityUtils.getCurrentUser().getId(), id, dto));
    }

    @PostMapping("/{id}/dispute-respond")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<ExchangeResponse> respondToDispute(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        String action = body != null ? body.get("action") : null;
        String responseMessage = body != null ? body.get("responseMessage") : null;
        return ResponseEntity.ok(exchangeService.respondToDispute(
                securityUtils.getCurrentUser().getId(), id, action, responseMessage));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<ExchangeResponse> cancelExchange(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        return ResponseEntity.ok(exchangeService.cancelExchange(securityUtils.getCurrentUser().getId(), id, reason));
    }

    @PostMapping("/{id}/verify")
    @PreAuthorize("hasRole('NETWORK_VERIFIER')")
    public ResponseEntity<ExchangeResponse> verifyExchange(
            @PathVariable Long id,
            @Valid @RequestBody VerifyExchangeDto dto) {
        return ResponseEntity.ok(verificationService.verifyExchange(securityUtils.getCurrentUser().getId(), id, dto));
    }
}
