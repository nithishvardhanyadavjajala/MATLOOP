package com.loopora.loopora_backend.entity;

import com.loopora.loopora_backend.entity.enums.VerificationDecision;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "exchange_verifications", indexes = {
        @Index(name = "idx_verifications_exchange", columnList = "exchange_id")
})
public class ExchangeVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exchange_id", nullable = false, foreignKey = @ForeignKey(name = "fk_verifications_exchange"))
    private Exchange exchange;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "verifier_id", nullable = false, foreignKey = @ForeignKey(name = "fk_verifications_verifier"))
    private User verifier;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private VerificationDecision decision;

    @Column(name = "verified_qty", nullable = false, precision = 12, scale = 2)
    private BigDecimal verifiedQty;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "verified_at", nullable = false)
    private LocalDateTime verifiedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
        if (this.verifiedAt == null) {
            this.verifiedAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Exchange getExchange() { return exchange; }
    public void setExchange(Exchange exchange) { this.exchange = exchange; }

    public User getVerifier() { return verifier; }
    public void setVerifier(User verifier) { this.verifier = verifier; }

    public VerificationDecision getDecision() { return decision; }
    public void setDecision(VerificationDecision decision) { this.decision = decision; }

    public BigDecimal getVerifiedQty() { return verifiedQty; }
    public void setVerifiedQty(BigDecimal verifiedQty) { this.verifiedQty = verifiedQty; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(LocalDateTime verifiedAt) { this.verifiedAt = verifiedAt; }

    public Instant getCreatedAt() { return createdAt; }
}
