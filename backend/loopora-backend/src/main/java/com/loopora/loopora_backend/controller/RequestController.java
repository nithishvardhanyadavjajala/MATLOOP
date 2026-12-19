package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.CreateExchangeRequestDto;
import com.loopora.loopora_backend.dto.request.RequestActionDto;
import com.loopora.loopora_backend.dto.response.ExchangeRequestResponse;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.security.UserPrincipal;
import com.loopora.loopora_backend.service.RequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class RequestController {

    private final RequestService requestService;
    private final SecurityUtils securityUtils;

    public RequestController(RequestService requestService, SecurityUtils securityUtils) {
        this.requestService = requestService;
        this.securityUtils = securityUtils;
    }

    @PostMapping("/material-listings/{id}/requests")
    @PreAuthorize("hasAnyRole('BUYER', 'SUPPLIER')")
    public ResponseEntity<ExchangeRequestResponse> createRequest(
            @PathVariable Long id,
            @Valid @RequestBody CreateExchangeRequestDto dto) {
        Long buyerId = securityUtils.getCurrentUser().getId();
        return ResponseEntity.status(HttpStatus.CREATED).body(requestService.createRequest(buyerId, id, dto));
    }

    @GetMapping("/exchange-requests")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<List<ExchangeRequestResponse>> getMyRequests() {
        UserPrincipal current = securityUtils.getCurrentUser();
        return ResponseEntity.ok(requestService.getRequestsForUser(current.getId(), current.getRole()));
    }

    @GetMapping("/exchange-requests/{id}")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<ExchangeRequestResponse> getRequestById(@PathVariable Long id) {
        UserPrincipal current = securityUtils.getCurrentUser();
        return ResponseEntity.ok(requestService.getRequestById(current.getId(), current.getRole(), id));
    }

    @PatchMapping("/exchange-requests/{id}")
    @PreAuthorize("hasAnyRole('SUPPLIER', 'BUYER')")
    public ResponseEntity<ExchangeRequestResponse> handleRequestAction(
            @PathVariable Long id,
            @Valid @RequestBody RequestActionDto dto) {
        Long userId = securityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(requestService.handleAction(userId, id, dto));
    }
}
