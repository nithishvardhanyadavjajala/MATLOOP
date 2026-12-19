package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.response.NotificationResponse;
import com.loopora.loopora_backend.dto.response.PagedResponse;
import com.loopora.loopora_backend.entity.Notification;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.entity.enums.NotificationType;
import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.NotificationRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void notifyUser(User recipient, String title, String message, NotificationType type, String refType, Long refId) {
        notifyUser(recipient, title, message, type, refType, refId, resolveDefaultRoute(type, refType, refId), null);
    }

    @Transactional
    public void notifyUser(
            User recipient,
            String title,
            String message,
            NotificationType type,
            String refType,
            Long refId,
            String actionRoute,
            String dedupKey) {
        if (recipient == null) return;
        if (dedupKey != null && !dedupKey.isBlank()
                && notificationRepository.existsByUserIdAndDedupKey(recipient.getId(), dedupKey)) {
            return;
        }
        Notification notification = new Notification();
        notification.setUser(recipient);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setReferenceType(refType);
        notification.setReferenceId(refId);
        notification.setActionRoute(actionRoute != null ? actionRoute : resolveDefaultRoute(type, refType, refId));
        notification.setDedupKey(dedupKey);
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyVerifiers(String title, String message, NotificationType type, String refType, Long refId) {
        List<User> verifiers = userRepository.findByRole(UserRole.NETWORK_VERIFIER);
        for (User verifier : verifiers) {
            notifyUser(verifier, title, message, type, refType, refId, resolveDefaultRoute(type, refType, refId), null);
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getUserNotifications(Long userId, String typeFilter) {
        List<NotificationType> matched = resolveFilterTypes(typeFilter);
        List<Notification> rows = matched != null
                ? notificationRepository.findByUserIdAndTypeInOrderByCreatedAtDesc(userId, matched)
                : notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return rows.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationResponse> getUserNotificationsPaged(Long userId, String typeFilter, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100));
        List<NotificationType> matched = resolveFilterTypes(typeFilter);
        Page<Notification> result = matched != null
                ? notificationRepository.findByUserIdAndTypeInOrderByCreatedAtDesc(userId, matched, pageable)
                : notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return PagedResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public NotificationResponse markRead(Long userId, Long notificationId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getUser().getId().equals(userId)) {
            throw new ForbiddenOperationException("Cannot update another user's notification");
        }
        n.setRead(true);
        notificationRepository.save(n);
        return toResponse(n);
    }

    @Transactional
    public void markAllRead(Long userId) {
        List<Notification> unread = notificationRepository.findByUserIdAndIsReadFalse(userId);
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
    }

    @Transactional
    public void deleteNotification(Long userId, Long notificationId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getUser().getId().equals(userId)) {
            throw new ForbiddenOperationException("Cannot delete another user's notification");
        }
        notificationRepository.delete(n);
    }

    private NotificationResponse toResponse(Notification n) {
        String category = normalizeCategory(n.getType());
        String route = n.getActionRoute() != null
                ? n.getActionRoute()
                : resolveDefaultRoute(n.getType(), n.getReferenceType(), n.getReferenceId());
        return new NotificationResponse(
                n.getId(), n.getTitle(), n.getMessage(), n.getType(), category,
                n.getReferenceType(), n.getReferenceId(), route, n.isRead(), n.getCreatedAt()
        );
    }

    private String normalizeCategory(NotificationType t) {
        if (t == null) return "SYSTEM";
        return switch (t) {
            case REQUEST_RECEIVED -> "REQUEST";
            case REQUEST_UPDATED -> "NEGOTIATION";
            case EXCHANGE_RESERVED, HANDOVER_CONFIRMED -> "EXCHANGE";
            case COLLECTION_SCHEDULED -> "DELIVERY";
            case DISPUTE_OPENED -> "DISPUTE";
            case FLAG_CREATED, FLAG_RESOLVED, EXCHANGE_VERIFIED -> "VERIFICATION";
            default -> t.name();
        };
    }

    private List<NotificationType> resolveFilterTypes(String filter) {
        if (filter == null || filter.isBlank() || "ALL".equalsIgnoreCase(filter)) {
            return null;
        }
        return switch (filter.trim().toUpperCase(Locale.ROOT)) {
            case "ACCOUNT" -> List.of(NotificationType.ACCOUNT);
            case "EMAIL_VERIFICATION" -> List.of(NotificationType.EMAIL_VERIFICATION);
            case "LISTING" -> List.of(NotificationType.LISTING);
            case "REQUEST" -> List.of(NotificationType.REQUEST, NotificationType.REQUEST_RECEIVED);
            case "NEGOTIATION" -> List.of(NotificationType.NEGOTIATION, NotificationType.REQUEST_UPDATED);
            case "EXCHANGE" -> List.of(NotificationType.EXCHANGE, NotificationType.EXCHANGE_RESERVED, NotificationType.HANDOVER_CONFIRMED);
            case "DELIVERY" -> List.of(NotificationType.DELIVERY, NotificationType.COLLECTION_SCHEDULED);
            case "OTP" -> List.of(NotificationType.OTP);
            case "PAYMENT" -> List.of(NotificationType.PAYMENT);
            case "DISPUTE" -> List.of(NotificationType.DISPUTE, NotificationType.DISPUTE_OPENED);
            case "VERIFICATION" -> List.of(NotificationType.VERIFICATION, NotificationType.FLAG_CREATED, NotificationType.FLAG_RESOLVED, NotificationType.EXCHANGE_VERIFIED);
            case "SYSTEM" -> List.of(NotificationType.SYSTEM);
            default -> List.of(NotificationType.valueOf(filter.trim().toUpperCase(Locale.ROOT)));
        };
    }

    private String resolveDefaultRoute(NotificationType type, String refType, Long refId) {
        if ("MATERIAL".equalsIgnoreCase(refType) || "LISTING".equalsIgnoreCase(refType)) {
            return refId != null ? "/materials/" + refId : "/marketplace";
        }
        if ("REQUEST".equalsIgnoreCase(refType)) {
            return "/requests";
        }
        if ("DIRECT_EXCHANGE".equalsIgnoreCase(refType)) {
            return "/direct-exchanges";
        }
        if ("EXCHANGE".equalsIgnoreCase(refType)) {
            return "/exchanges";
        }
        if ("FLAG".equalsIgnoreCase(refType)) {
            return "/verifier/workspace";
        }
        if (type == NotificationType.EMAIL_VERIFICATION || type == NotificationType.ACCOUNT) {
            return "/profile";
        }
        return "/notifications";
    }
}
