package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.response.NotificationResponse;
import com.loopora.loopora_backend.dto.response.OperationResponse;
import com.loopora.loopora_backend.dto.response.PagedResponse;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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
    public ResponseEntity<List<NotificationResponse>> getNotifications(@RequestParam(required = false) String type) {
        return ResponseEntity.ok(notificationService.getUserNotifications(securityUtils.getCurrentUser().getId(), type));
    }

    @GetMapping("/paged")
    public ResponseEntity<PagedResponse<NotificationResponse>> getNotificationsPaged(
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
                notificationService.getUserNotificationsPaged(securityUtils.getCurrentUser().getId(), type, page, size));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount() {
        long count = notificationService.getUnreadCount(securityUtils.getCurrentUser().getId());
        return ResponseEntity.ok(Map.of("unreadCount", count));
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

    @DeleteMapping("/{id}")
    public ResponseEntity<OperationResponse> deleteNotification(@PathVariable Long id) {
        Long userId = securityUtils.getCurrentUser().getId();
        notificationService.deleteNotification(userId, id);
        return ResponseEntity.ok(new OperationResponse(id, "DELETED", "Notification deleted"));
    }
}
