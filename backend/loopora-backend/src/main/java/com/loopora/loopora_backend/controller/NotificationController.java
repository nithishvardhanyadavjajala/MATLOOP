package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.response.NotificationResponse;
import com.loopora.loopora_backend.dto.response.OperationResponse;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final SecurityUtils securityUtils;

    public NotificationController(NotificationService notificationService, SecurityUtils securityUtils) {
        this.notificationService = notificationService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getNotifications() {
        return ResponseEntity.ok(notificationService.getUserNotifications(securityUtils.getCurrentUser().getId()));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markRead(@PathVariable Long id) {
        return ResponseEntity.ok(notificationService.markRead(securityUtils.getCurrentUser().getId(), id));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<OperationResponse> markAllRead() {
        Long userId = securityUtils.getCurrentUser().getId();
        notificationService.markAllRead(userId);
        return ResponseEntity.ok(new OperationResponse(userId, "READ", "All notifications marked as read"));
    }
}
