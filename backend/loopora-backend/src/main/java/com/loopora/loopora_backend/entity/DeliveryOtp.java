package com.loopora.loopora_backend.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "delivery_otps", indexes = {
        @Index(name = "idx_delivery_otp_exchange", columnList = "exchange_id,schedule_version")
})
public class DeliveryOtp {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exchange_id", nullable = false, foreignKey = @ForeignKey(name = "fk_otp_exchange"))
    private Exchange exchange;

    @Column(name = "schedule_version", nullable = false)
    private int scheduleVersion;

    @Column(name = "otp_hash", nullable = false, length = 128)
    private String otpHash;

    @Column(name = "otp_salt", nullable = false, length = 64)
    private String otpSalt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "attempt_count", nullable = false)
    private int attemptCount = 0;

    @Column(name = "max_attempts", nullable = false)
    private int maxAttempts = 5;

    @Column(name = "resend_cooldown_until", nullable = false)
    private Instant resendCooldownUntil;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "invalidated_at")
    private Instant invalidatedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Exchange getExchange() { return exchange; }
    public void setExchange(Exchange exchange) { this.exchange = exchange; }
    public int getScheduleVersion() { return scheduleVersion; }
    public void setScheduleVersion(int scheduleVersion) { this.scheduleVersion = scheduleVersion; }
    public String getOtpHash() { return otpHash; }
    public void setOtpHash(String otpHash) { this.otpHash = otpHash; }
    public String getOtpSalt() { return otpSalt; }
    public void setOtpSalt(String otpSalt) { this.otpSalt = otpSalt; }
    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
    public int getAttemptCount() { return attemptCount; }
    public void setAttemptCount(int attemptCount) { this.attemptCount = attemptCount; }
    public int getMaxAttempts() { return maxAttempts; }
    public void setMaxAttempts(int maxAttempts) { this.maxAttempts = maxAttempts; }
    public Instant getResendCooldownUntil() { return resendCooldownUntil; }
    public void setResendCooldownUntil(Instant resendCooldownUntil) { this.resendCooldownUntil = resendCooldownUntil; }
    public Instant getUsedAt() { return usedAt; }
    public void setUsedAt(Instant usedAt) { this.usedAt = usedAt; }
    public Instant getInvalidatedAt() { return invalidatedAt; }
    public void setInvalidatedAt(Instant invalidatedAt) { this.invalidatedAt = invalidatedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
