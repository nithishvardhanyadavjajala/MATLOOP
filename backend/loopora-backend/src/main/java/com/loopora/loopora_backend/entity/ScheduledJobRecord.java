package com.loopora.loopora_backend.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "scheduled_jobs", uniqueConstraints = {
        @UniqueConstraint(name = "uk_scheduled_job_key", columnNames = "job_key")
}, indexes = {
        @Index(name = "idx_sched_job_status", columnList = "status,scheduled_for_utc")
})
public class ScheduledJobRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "job_key", nullable = false, length = 180)
    private String jobKey;

    @Column(name = "job_type", nullable = false, length = 60)
    private String jobType;

    @Column(name = "reference_type", length = 50)
    private String referenceType;

    @Column(name = "reference_id")
    private Long referenceId;

    @Column(name = "scheduled_for_utc", nullable = false)
    private Instant scheduledForUtc;

    @Column(nullable = false, length = 24)
    private String status = "COMPLETED";

    @Column(nullable = false)
    private int attempts = 1;

    @Column(name = "last_error", length = 500)
    private String lastError;

    @Column(name = "executed_at")
    private Instant executedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getJobKey() { return jobKey; }
    public void setJobKey(String jobKey) { this.jobKey = jobKey; }
    public String getJobType() { return jobType; }
    public void setJobType(String jobType) { this.jobType = jobType; }
    public String getReferenceType() { return referenceType; }
    public void setReferenceType(String referenceType) { this.referenceType = referenceType; }
    public Long getReferenceId() { return referenceId; }
    public void setReferenceId(Long referenceId) { this.referenceId = referenceId; }
    public Instant getScheduledForUtc() { return scheduledForUtc; }
    public void setScheduledForUtc(Instant scheduledForUtc) { this.scheduledForUtc = scheduledForUtc; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getAttempts() { return attempts; }
    public void setAttempts(int attempts) { this.attempts = attempts; }
    public String getLastError() { return lastError; }
    public void setLastError(String lastError) { this.lastError = lastError; }
    public Instant getExecutedAt() { return executedAt; }
    public void setExecutedAt(Instant executedAt) { this.executedAt = executedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
