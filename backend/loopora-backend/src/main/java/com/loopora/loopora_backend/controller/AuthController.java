package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.LanguagePreferenceRequest;
import com.loopora.loopora_backend.dto.request.LoginRequest;
import com.loopora.loopora_backend.dto.request.RefreshTokenRequest;
import com.loopora.loopora_backend.dto.request.RegisterRequest;
import com.loopora.loopora_backend.dto.request.ResendVerificationRequest;
import com.loopora.loopora_backend.dto.request.SwitchWorkspaceRequest;
import com.loopora.loopora_backend.dto.request.VerifyEmailRequest;
import com.loopora.loopora_backend.dto.response.AuthResponse;
import com.loopora.loopora_backend.dto.response.OperationResponse;
import com.loopora.loopora_backend.dto.response.UserProfileResponse;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final SecurityUtils securityUtils;

    public AuthController(AuthService authService, SecurityUtils securityUtils) {
        this.authService = authService;
        this.securityUtils = securityUtils;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ResponseEntity.ok(authService.refreshAccessToken(request.refreshToken()));
    }

    @PostMapping("/logout")
    public ResponseEntity<OperationResponse> logout(@RequestBody(required = false) RefreshTokenRequest request) {
        String rt = request != null ? request.refreshToken() : null;
        return ResponseEntity.ok(authService.logout(securityUtils.getCurrentUser().getId(), rt));
    }

    @PostMapping("/switch-workspace")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<AuthResponse> switchWorkspace(@Valid @RequestBody SwitchWorkspaceRequest request) {
        return ResponseEntity.ok(authService.switchWorkspace(securityUtils.getCurrentUser().getId(), request.workspace()));
    }

    @GetMapping("/verify-email")
    public ResponseEntity<UserProfileResponse> verifyEmailByQuery(@RequestParam String token) {
        return ResponseEntity.ok(authService.verifyEmail(token));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<UserProfileResponse> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        return ResponseEntity.ok(authService.verifyEmail(request.token()));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<OperationResponse> resendVerification(@Valid @RequestBody ResendVerificationRequest request) {
        return ResponseEntity.ok(authService.resendEmailVerificationByEmail(request.email()));
    }

    @GetMapping("/verification-status")
    public ResponseEntity<java.util.Map<String, Object>> verificationStatus(
            @RequestParam(required = false) String email,
            org.springframework.security.core.Authentication authentication) {
        Long authUserId = (authentication != null && authentication.getPrincipal() instanceof com.loopora.loopora_backend.security.UserPrincipal up)
                ? up.getId()
                : null;
        return ResponseEntity.ok(authService.getVerificationStatus(authUserId, email));
    }

    @PatchMapping("/language")
    public ResponseEntity<UserProfileResponse> updateLanguage(@Valid @RequestBody LanguagePreferenceRequest request) {
        return ResponseEntity.ok(authService.updatePreferredLanguage(securityUtils.getCurrentUser().getId(), request.language()));
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> me() {
        return ResponseEntity.ok(authService.getProfile(securityUtils.getCurrentUser().getId()));
    }
}
