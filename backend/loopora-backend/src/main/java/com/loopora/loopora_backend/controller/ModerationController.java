package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.ReviewFlagDto;
import com.loopora.loopora_backend.dto.response.ExchangeVerificationResponse;
import com.loopora.loopora_backend.dto.response.ListingFlagResponse;
import com.loopora.loopora_backend.entity.enums.FlagStatus;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.security.UserPrincipal;
import com.loopora.loopora_backend.service.ModerationAndVerificationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ModerationController {

    private final ModerationAndVerificationService moderationService;
    private final SecurityUtils securityUtils;

    public ModerationController(ModerationAndVerificationService moderationService, SecurityUtils securityUtils) {
        this.moderationService = moderationService;
        this.securityUtils = securityUtils;
    }

    @GetMapping("/flags")
    public ResponseEntity<List<ListingFlagResponse>> getFlags(@RequestParam(required = false) FlagStatus status) {
        UserPrincipal current = securityUtils.getCurrentUser();
        return ResponseEntity.ok(moderationService.getFlags(current.getId(), current.getRole(), status));
    }

    @PatchMapping("/flags/{id}/review")
    @PreAuthorize("hasRole('NETWORK_VERIFIER')")
    public ResponseEntity<ListingFlagResponse> reviewFlag(
            @PathVariable Long id,
            @Valid @RequestBody ReviewFlagDto dto) {
        return ResponseEntity.ok(moderationService.reviewFlag(securityUtils.getCurrentUser().getId(), id, dto));
    }

    @GetMapping("/verifications")
    @PreAuthorize("hasRole('NETWORK_VERIFIER')")
    public ResponseEntity<List<ExchangeVerificationResponse>> getVerifications() {
        return ResponseEntity.ok(moderationService.getAllVerifications());
    }
}
