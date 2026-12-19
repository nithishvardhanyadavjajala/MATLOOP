package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.EmailOutboxEntity;
import com.loopora.loopora_backend.entity.enums.EmailOutboxStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface EmailOutboxRepository extends JpaRepository<EmailOutboxEntity, Long> {
    boolean existsByDedupKey(String dedupKey);
    long countByStatus(EmailOutboxStatus status);
    List<EmailOutboxEntity> findByStatusInAndNextRetryAtLessThanEqual(List<EmailOutboxStatus> statuses, Instant now);
    List<EmailOutboxEntity> findByRecipientEmailIgnoreCaseOrderByCreatedAtDesc(String recipientEmail);

    @Query("""
            SELECT e FROM EmailOutboxEntity e
            WHERE e.status IN :statuses
              AND (e.nextRetryAt IS NULL OR e.nextRetryAt <= :now)
            ORDER BY e.createdAt ASC
            """)
    List<EmailOutboxEntity> findDueOutboxJobs(
            @Param("statuses") List<EmailOutboxStatus> statuses,
            @Param("now") Instant now);
}
