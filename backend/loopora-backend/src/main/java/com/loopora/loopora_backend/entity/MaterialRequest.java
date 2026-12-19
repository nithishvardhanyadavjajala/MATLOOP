package com.loopora.loopora_backend.entity;

import com.loopora.loopora_backend.entity.enums.FulfillmentMode;
import com.loopora.loopora_backend.entity.enums.RequestStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "material_requests", indexes = {
        @Index(name = "idx_requests_listing", columnList = "listing_id"),
        @Index(name = "idx_requests_buyer", columnList = "buyer_id"),
        @Index(name = "idx_requests_status", columnList = "status")
})
public class MaterialRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "listing_id", nullable = false, foreignKey = @ForeignKey(name = "fk_requests_listing"))
    private Material listing;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buyer_id", nullable = false, foreignKey = @ForeignKey(name = "fk_requests_buyer"))
    private User buyer;

    @Column(name = "requested_qty", nullable = false, precision = 12, scale = 2)
    private BigDecimal requestedQty;

    @Column(name = "agreed_qty", precision = 12, scale = 2)
    private BigDecimal agreedQty;

    @Column(name = "quoted_price", precision = 12, scale = 2)
    private BigDecimal quotedPrice;

    @Column(name = "proposed_terms", columnDefinition = "TEXT")
    private String proposedTerms;

    @Column(name = "preferred_pickup_date")
    private LocalDate preferredPickupDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "fulfillment_mode", nullable = false, length = 30)
    private FulfillmentMode fulfillmentMode = FulfillmentMode.LOCAL_COLLECTION;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private RequestStatus status = RequestStatus.PENDING;

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt ASC, id ASC")
    private List<RequestNegotiation> negotiations = new ArrayList<>();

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

    public Material getListing() { return listing; }
    public void setListing(Material listing) { this.listing = listing; }

    public User getBuyer() { return buyer; }
    public void setBuyer(User buyer) { this.buyer = buyer; }

    public BigDecimal getRequestedQty() { return requestedQty; }
    public void setRequestedQty(BigDecimal requestedQty) { this.requestedQty = requestedQty; }

    public BigDecimal getAgreedQty() { return agreedQty; }
    public void setAgreedQty(BigDecimal agreedQty) { this.agreedQty = agreedQty; }

    public BigDecimal getQuotedPrice() { return quotedPrice; }
    public void setQuotedPrice(BigDecimal quotedPrice) { this.quotedPrice = quotedPrice; }

    public String getProposedTerms() { return proposedTerms; }
    public void setProposedTerms(String proposedTerms) { this.proposedTerms = proposedTerms; }

    public LocalDate getPreferredPickupDate() { return preferredPickupDate; }
    public void setPreferredPickupDate(LocalDate preferredPickupDate) { this.preferredPickupDate = preferredPickupDate; }

    public FulfillmentMode getFulfillmentMode() { return fulfillmentMode; }
    public void setFulfillmentMode(FulfillmentMode fulfillmentMode) { this.fulfillmentMode = fulfillmentMode; }

    public RequestStatus getStatus() { return status; }
    public void setStatus(RequestStatus status) { this.status = status; }

    public List<RequestNegotiation> getNegotiations() { return negotiations; }
    public void setNegotiations(List<RequestNegotiation> negotiations) { this.negotiations = negotiations; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
