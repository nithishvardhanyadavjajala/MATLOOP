package com.loopora.loopora_backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "direct_exchange_negotiations", indexes = {
        @Index(name = "idx_direct_neg_exchange", columnList = "direct_exchange_id")
})
public class DirectExchangeNegotiation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "direct_exchange_id", nullable = false, foreignKey = @ForeignKey(name = "fk_direct_neg_exchange"))
    private DirectExchange directExchange;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_id", nullable = false, foreignKey = @ForeignKey(name = "fk_direct_neg_sender"))
    private User sender;

    @Column(name = "action_type", nullable = false, length = 32)
    private String actionType;

    @Column(name = "offered_qty", precision = 12, scale = 2)
    private BigDecimal offeredQty;

    @Column(name = "requested_qty", precision = 12, scale = 2)
    private BigDecimal requestedQty;

    @Column(name = "monetary_difference", precision = 12, scale = 2)
    private BigDecimal monetaryDifference;

    @Column(columnDefinition = "TEXT")
    private String terms;

    @Column(name = "collection_arrangement", length = 500)
    private String collectionArrangement;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public DirectExchange getDirectExchange() { return directExchange; }
    public void setDirectExchange(DirectExchange directExchange) { this.directExchange = directExchange; }
    public User getSender() { return sender; }
    public void setSender(User sender) { this.sender = sender; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public BigDecimal getOfferedQty() { return offeredQty; }
    public void setOfferedQty(BigDecimal offeredQty) { this.offeredQty = offeredQty; }
    public BigDecimal getRequestedQty() { return requestedQty; }
    public void setRequestedQty(BigDecimal requestedQty) { this.requestedQty = requestedQty; }
    public BigDecimal getMonetaryDifference() { return monetaryDifference; }
    public void setMonetaryDifference(BigDecimal monetaryDifference) { this.monetaryDifference = monetaryDifference; }
    public String getTerms() { return terms; }
    public void setTerms(String terms) { this.terms = terms; }
    public String getCollectionArrangement() { return collectionArrangement; }
    public void setCollectionArrangement(String collectionArrangement) { this.collectionArrangement = collectionArrangement; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public Instant getCreatedAt() { return createdAt; }
}
