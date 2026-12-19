package com.loopora.loopora_backend.entity;

import com.loopora.loopora_backend.entity.enums.DirectExchangeStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "direct_exchanges", indexes = {
        @Index(name = "idx_direct_ex_initiator", columnList = "initiator_id"),
        @Index(name = "idx_direct_ex_receiver", columnList = "receiver_id"),
        @Index(name = "idx_direct_ex_status", columnList = "status")
})
public class DirectExchange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "initiator_id", nullable = false, foreignKey = @ForeignKey(name = "fk_direct_ex_initiator"))
    private User initiator;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "receiver_id", nullable = false, foreignKey = @ForeignKey(name = "fk_direct_ex_receiver"))
    private User receiver;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "offered_material_id", nullable = false, foreignKey = @ForeignKey(name = "fk_direct_ex_offered"))
    private Material offeredMaterial;

    @Column(name = "offered_qty", nullable = false, precision = 12, scale = 2)
    private BigDecimal offeredQty;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requested_material_id", nullable = false, foreignKey = @ForeignKey(name = "fk_direct_ex_requested"))
    private Material requestedMaterial;

    @Column(name = "requested_qty", nullable = false, precision = 12, scale = 2)
    private BigDecimal requestedQty;

    @Column(name = "monetary_difference", precision = 12, scale = 2)
    private BigDecimal monetaryDifference;

    @Column(length = 10)
    private String currency = "INR";

    @Column(columnDefinition = "TEXT")
    private String terms;

    @Column(name = "collection_arrangement", length = 500)
    private String collectionArrangement;

    @Column(name = "pickup_slot")
    private LocalDateTime pickupSlot;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private DirectExchangeStatus status = DirectExchangeStatus.PROPOSED;

    @Column(name = "last_turn_user_id")
    private Long lastTurnUserId;

    @Column(name = "initiator_confirmed", nullable = false)
    private boolean initiatorConfirmed = false;

    @Column(name = "receiver_confirmed", nullable = false)
    private boolean receiverConfirmed = false;

    @Column(name = "dispute_notes", columnDefinition = "TEXT")
    private String disputeNotes;

    @Column(name = "inventory_reserved", nullable = false)
    private boolean inventoryReserved = false;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @OneToMany(mappedBy = "directExchange", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt ASC, id ASC")
    private List<DirectExchangeNegotiation> negotiations = new ArrayList<>();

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
    public User getInitiator() { return initiator; }
    public void setInitiator(User initiator) { this.initiator = initiator; }
    public User getReceiver() { return receiver; }
    public void setReceiver(User receiver) { this.receiver = receiver; }
    public Material getOfferedMaterial() { return offeredMaterial; }
    public void setOfferedMaterial(Material offeredMaterial) { this.offeredMaterial = offeredMaterial; }
    public BigDecimal getOfferedQty() { return offeredQty; }
    public void setOfferedQty(BigDecimal offeredQty) { this.offeredQty = offeredQty; }
    public Material getRequestedMaterial() { return requestedMaterial; }
    public void setRequestedMaterial(Material requestedMaterial) { this.requestedMaterial = requestedMaterial; }
    public BigDecimal getRequestedQty() { return requestedQty; }
    public void setRequestedQty(BigDecimal requestedQty) { this.requestedQty = requestedQty; }
    public BigDecimal getMonetaryDifference() { return monetaryDifference; }
    public void setMonetaryDifference(BigDecimal monetaryDifference) { this.monetaryDifference = monetaryDifference; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getTerms() { return terms; }
    public void setTerms(String terms) { this.terms = terms; }
    public String getCollectionArrangement() { return collectionArrangement; }
    public void setCollectionArrangement(String collectionArrangement) { this.collectionArrangement = collectionArrangement; }
    public LocalDateTime getPickupSlot() { return pickupSlot; }
    public void setPickupSlot(LocalDateTime pickupSlot) { this.pickupSlot = pickupSlot; }
    public DirectExchangeStatus getStatus() { return status; }
    public void setStatus(DirectExchangeStatus status) { this.status = status; }
    public Long getLastTurnUserId() { return lastTurnUserId; }
    public void setLastTurnUserId(Long lastTurnUserId) { this.lastTurnUserId = lastTurnUserId; }
    public boolean isInitiatorConfirmed() { return initiatorConfirmed; }
    public void setInitiatorConfirmed(boolean initiatorConfirmed) { this.initiatorConfirmed = initiatorConfirmed; }
    public boolean isReceiverConfirmed() { return receiverConfirmed; }
    public void setReceiverConfirmed(boolean receiverConfirmed) { this.receiverConfirmed = receiverConfirmed; }
    public String getDisputeNotes() { return disputeNotes; }
    public void setDisputeNotes(String disputeNotes) { this.disputeNotes = disputeNotes; }
    public boolean isInventoryReserved() { return inventoryReserved; }
    public void setInventoryReserved(boolean inventoryReserved) { this.inventoryReserved = inventoryReserved; }
    public List<DirectExchangeNegotiation> getNegotiations() { return negotiations; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
