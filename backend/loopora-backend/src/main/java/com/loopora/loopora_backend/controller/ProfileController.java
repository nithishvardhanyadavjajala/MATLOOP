package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.ProfileUpdateRequest;
import com.loopora.loopora_backend.dto.response.UserProfileResponse;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final AuthService authService;
    private final SecurityUtils securityUtils;

    public ProfileController(AuthService authService, SecurityUtils securityUtils) {
        this.authService = authService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    public ResponseEntity<UserProfileResponse> getProfile() {
        return ResponseEntity.ok(authService.getProfile(securityUtils.getCurrentUser().getId()));
    }

    @PutMapping
    public ResponseEntity<UserProfileResponse> updateProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return ResponseEntity.ok(authService.updateProfile(securityUtils.getCurrentUser().getId(), request));
    }
}
