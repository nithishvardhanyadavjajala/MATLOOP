package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.LoginRequest;
import com.loopora.loopora_backend.dto.request.RegisterRequest;
import com.loopora.loopora_backend.dto.response.AuthResponse;
import com.loopora.loopora_backend.dto.response.UserProfileResponse;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> me() {
        return ResponseEntity.ok(authService.getProfile(securityUtils.getCurrentUser().getId()));
    }
}
