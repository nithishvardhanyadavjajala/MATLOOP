package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.CreateDirectExchangeDto;
import com.loopora.loopora_backend.dto.request.DirectExchangeActionDto;
import com.loopora.loopora_backend.dto.request.VerifyExchangeDto;
import com.loopora.loopora_backend.dto.response.DirectExchangeResponse;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.security.UserPrincipal;
import com.loopora.loopora_backend.service.DirectExchangeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/direct-exchanges")
public class DirectExchangeController {

    private final DirectExchangeService directExchangeService;
    private final SecurityUtils securityUtils;

    public DirectExchangeController(DirectExchangeService directExchangeService, SecurityUtils securityUtils) {
        this.directExchangeService = directExchangeService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    public ResponseEntity<List<DirectExchangeResponse>> listDirectExchanges() {
        UserPrincipal current = securityUtils.getCurrentUser();
        return ResponseEntity.ok(directExchangeService.listForUser(current.getId(), current.getRole()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<DirectExchangeResponse> propose(@Valid @RequestBody CreateDirectExchangeDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(directExchangeService.proposeDirectExchange(securityUtils.getCurrentUser().getId(), dto));
    }

    @PatchMapping("/{id}/action")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<DirectExchangeResponse> act(
            @PathVariable Long id,
            @Valid @RequestBody DirectExchangeActionDto dto) {
        return ResponseEntity.ok(directExchangeService.handleAction(securityUtils.getCurrentUser().getId(), id, dto));
    }

    @PostMapping("/{id}/verify")
    @PreAuthorize("hasRole('NETWORK_VERIFIER')")
    public ResponseEntity<DirectExchangeResponse> verify(
            @PathVariable Long id,
            @Valid @RequestBody VerifyExchangeDto dto) {
        return ResponseEntity.ok(directExchangeService.verifyDirectExchange(securityUtils.getCurrentUser().getId(), id, dto));
    }
}
