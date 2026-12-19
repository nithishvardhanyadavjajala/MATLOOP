package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.ScheduledJobRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ScheduledJobRecordRepository extends JpaRepository<ScheduledJobRecord, Long> {
    boolean existsByJobKey(String jobKey);
    Optional<ScheduledJobRecord> findByJobKey(String jobKey);
}
