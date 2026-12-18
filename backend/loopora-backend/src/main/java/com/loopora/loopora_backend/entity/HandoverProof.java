package com.loopora.loopora_backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "handover_proofs", uniqueConstraints = {
        @UniqueConstraint(name = "uk_handover_proof_exchange", columnNames = "exchange_id")
})
public class HandoverProof {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exchange_id", nullable = false, foreignKey = @ForeignKey(name = "fk_handover_exchange"))
    private Exchange exchange;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "submitted_by_id", foreignKey = @ForeignKey(name = "fk_handover_submitter"))
    private User submittedBy;

    @Column(name = "supplier_qty", precision = 12, scale = 2)
    private BigDecimal supplierQty;

    @Column(name = "buyer_qty", precision = 12, scale = 2)
    private BigDecimal buyerQty;

    @Column(name = "proof_url", length = 500)
    private String proofUrl;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "discrepancy_detected", nullable = false)
    private boolean discrepancyDetected = false;

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Exchange getExchange() { return exchange; }
    public void setExchange(Exchange exchange) { this.exchange = exchange; }

    public User getSubmittedBy() { return submittedBy; }
    public void setSubmittedBy(User submittedBy) { this.submittedBy = submittedBy; }

    public BigDecimal getSupplierQty() { return supplierQty; }
    public void setSupplierQty(BigDecimal supplierQty) { this.supplierQty = supplierQty; }

    public BigDecimal getBuyerQty() { return buyerQty; }
    public void setBuyerQty(BigDecimal buyerQty) { this.buyerQty = buyerQty; }

    public String getProofUrl() { return proofUrl; }
    public void setProofUrl(String proofUrl) { this.proofUrl = proofUrl; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public boolean isDiscrepancyDetected() { return discrepancyDetected; }
    public void setDiscrepancyDetected(boolean discrepancyDetected) { this.discrepancyDetected = discrepancyDetected; }

    public LocalDateTime getConfirmedAt() { return confirmedAt; }
    public void setConfirmedAt(LocalDateTime confirmedAt) { this.confirmedAt = confirmedAt; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
