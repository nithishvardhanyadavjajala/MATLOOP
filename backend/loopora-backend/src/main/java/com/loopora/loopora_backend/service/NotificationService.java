package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.response.NotificationResponse;
import com.loopora.loopora_backend.entity.Notification;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.entity.enums.NotificationType;
import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.NotificationRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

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
        Notification notification = new Notification();
        notification.setUser(recipient);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setReferenceType(refType);
        notification.setReferenceId(refId);
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyVerifiers(String title, String message, NotificationType type, String refType, Long refId) {
        List<User> verifiers = userRepository.findByRole(UserRole.NETWORK_VERIFIER);
        for (User verifier : verifiers) {
            notifyUser(verifier, title, message, type, refType, refId);
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getUserNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(n -> new NotificationResponse(
                        n.getId(), n.getTitle(), n.getMessage(), n.getType(),
                        n.getReferenceType(), n.getReferenceId(), n.isRead(), n.getCreatedAt()
                ))
                .toList();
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
        return new NotificationResponse(
                n.getId(), n.getTitle(), n.getMessage(), n.getType(),
                n.getReferenceType(), n.getReferenceId(), n.isRead(), n.getCreatedAt()
        );
    }

    @Transactional
    public void markAllRead(Long userId) {
        List<Notification> unread = notificationRepository.findByUserIdAndIsReadFalse(userId);
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
    }
}
