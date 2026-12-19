package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.response.AuditLogResponse;
import com.loopora.loopora_backend.dto.response.PagedResponse;
import com.loopora.loopora_backend.entity.AuditLog;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.repository.AuditLogRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(
            User actor,
            String action,
            String resourceType,
            Long resourceId,
            String referenceCode,
            String previousState,
            String newState,
            String reason) {
        AuditLog log = new AuditLog();
        if (actor != null) {
            log.setActorId(actor.getId());
            log.setActorEmail(actor.getEmail());
            log.setActorRole(actor.getRole() != null ? actor.getRole().name() : null);
        } else {
            log.setActorEmail("SYSTEM");
            log.setActorRole("SYSTEM");
        }
        log.setAction(action);
        log.setResourceType(resourceType);
        log.setResourceId(resourceId);
        log.setReferenceCode(referenceCode);
        log.setPreviousState(previousState);
        log.setNewState(newState);
        if (reason != null && reason.length() > 500) {
            log.setReason(reason.substring(0, 497) + "...");
        } else {
            log.setReason(reason);
        }
        auditLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AuditLogResponse> search(
            String action,
            String resourceType,
            String search,
            LocalDate startDate,
            LocalDate endDate,
            int page,
            int size) {
        Specification<AuditLog> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (action != null && !action.isBlank()) {
                predicates.add(cb.equal(cb.upper(root.get("action")), action.trim().toUpperCase()));
            }
            if (resourceType != null && !resourceType.isBlank()) {
                predicates.add(cb.equal(cb.upper(root.get("resourceType")), resourceType.trim().toUpperCase()));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(cb.coalesce(root.get("actorEmail"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("referenceCode"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("reason"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("newState"), "")), pattern)
                ));
            }
            if (startDate != null) {
                Instant start = startDate.atStartOfDay().toInstant(ZoneOffset.UTC);
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), start));
            }
            if (endDate != null) {
                Instant end = endDate.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
                predicates.add(cb.lessThan(root.get("createdAt"), end));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        PageRequest pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "createdAt", "id")
        );
        Page<AuditLog> res = auditLogRepository.findAll(spec, pageable);
        return PagedResponse.from(res.map(a -> new AuditLogResponse(
                a.getId(),
                a.getActorId(),
                a.getActorEmail(),
                a.getActorRole(),
                a.getAction(),
                a.getResourceType(),
                a.getResourceId(),
                a.getReferenceCode(),
                a.getPreviousState(),
                a.getNewState(),
                a.getReason(),
                a.getCreatedAt()
        )));
    }
}
