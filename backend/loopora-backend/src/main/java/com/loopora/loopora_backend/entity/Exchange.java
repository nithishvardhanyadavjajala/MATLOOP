package com.loopora.loopora_backend.entity;

import com.loopora.loopora_backend.entity.enums.DeliveryTrackingStatus;
import com.loopora.loopora_backend.entity.enums.ExchangeStatus;
import com.loopora.loopora_backend.entity.enums.FulfillmentMode;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "exchanges",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_exchanges_request", columnNames = "request_id")
        },
        indexes = {
                @Index(name = "idx_exchanges_supplier", columnList = "supplier_id"),
                @Index(name = "idx_exchanges_buyer", columnList = "buyer_id"),
                @Index(name = "idx_exchanges_status", columnList = "status")
        })
public class Exchange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false, foreignKey = @ForeignKey(name = "fk_exchanges_request"))
    private MaterialRequest request;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "listing_id", nullable = false, foreignKey = @ForeignKey(name = "fk_exchanges_listing"))
    private Material listing;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false, foreignKey = @ForeignKey(name = "fk_exchanges_supplier"))
    private User supplier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buyer_id", nullable = false, foreignKey = @ForeignKey(name = "fk_exchanges_buyer"))
    private User buyer;

    @Column(name = "agreed_qty", nullable = false, precision = 12, scale = 2)
    private BigDecimal agreedQty;

    @Column(name = "pickup_slot")
    private LocalDateTime pickupSlot;

    @Column(name = "collection_location", length = 255)
    private String collectionLocation;

    @Column(name = "schedule_notes", columnDefinition = "TEXT")
    private String scheduleNotes;

    @Column(name = "supplier_confirmed", nullable = false)
    private boolean supplierConfirmed = false;

    @Column(name = "supplier_confirmed_qty", precision = 12, scale = 2)
    private BigDecimal supplierConfirmedQty;

    @Column(name = "supplier_confirmed_at")
    private LocalDateTime supplierConfirmedAt;

    @Column(name = "buyer_confirmed", nullable = false)
    private boolean buyerConfirmed = false;

    @Column(name = "buyer_confirmed_qty", precision = 12, scale = 2)
    private BigDecimal buyerConfirmedQty;

    @Column(name = "buyer_confirmed_at")
    private LocalDateTime buyerConfirmedAt;

    @Column(name = "verified_qty", precision = 12, scale = 2)
    private BigDecimal verifiedQty;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ExchangeStatus status = ExchangeStatus.RESERVED;

    @Enumerated(EnumType.STRING)
    @Column(name = "tracking_status", length = 32)
    private DeliveryTrackingStatus trackingStatus = DeliveryTrackingStatus.ACCEPTED;

    @Enumerated(EnumType.STRING)
    @Column(name = "fulfillment_mode", length = 32)
    private FulfillmentMode fulfillmentMode = FulfillmentMode.LOCAL_COLLECTION;

    @Column(name = "carrier_name", length = 120)
    private String carrierName;

    @Column(name = "tracking_reference", length = 120)
    private String trackingReference;

    @Column(name = "tracking_updated_at")
    private Instant trackingUpdatedAt;

    @Column(name = "schedule_version")
    private Integer scheduleVersion = 0;

    @Column(name = "otp_verified_at")
    private Instant otpVerifiedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "dispute_photo_url", length = 500)
    private String disputePhotoUrl;

    @Column(name = "dispute_reason", length = 500)
    private String disputeReason;

    @Column(name = "dispute_notes", columnDefinition = "TEXT")
    private String disputeNotes;

    @Column(name = "dispute_raised_at")
    private Instant disputeRaisedAt;

    @Column(name = "verifier_intimated_at")
    private Instant verifierIntimatedAt;

    @Column(name = "verifier_intimation_message", columnDefinition = "TEXT")
    private String verifierIntimationMessage;

    @Column(name = "verifier_requested_resolution", length = 40)
    private String verifierRequestedResolution;

    @Column(name = "supplier_dispute_response", columnDefinition = "TEXT")
    private String supplierDisputeResponse;

    @Column(name = "supplier_dispute_action", length = 40)
    private String supplierDisputeAction;

    @Column(name = "supplier_responded_at")
    private Instant supplierRespondedAt;

    @Column(name = "dispute_escalation_level", nullable = false)
    private int disputeEscalationLevel = 0;

    @Column(name = "management_refund_issued", nullable = false)
    private boolean managementRefundIssued = false;

    @Column(name = "management_refund_amount", precision = 12, scale = 2)
    private BigDecimal managementRefundAmount;

    @Column(name = "management_refund_at")
    private Instant managementRefundAt;

    @OneToOne(mappedBy = "exchange", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private HandoverProof handoverProof;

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

    public MaterialRequest getRequest() { return request; }
    public void setRequest(MaterialRequest request) { this.request = request; }

    public Material getListing() { return listing; }
    public void setListing(Material listing) { this.listing = listing; }

    public User getSupplier() { return supplier; }
    public void setSupplier(User supplier) { this.supplier = supplier; }

    public User getBuyer() { return buyer; }
    public void setBuyer(User buyer) { this.buyer = buyer; }

    public BigDecimal getAgreedQty() { return agreedQty; }
    public void setAgreedQty(BigDecimal agreedQty) { this.agreedQty = agreedQty; }

    public LocalDateTime getPickupSlot() { return pickupSlot; }
    public void setPickupSlot(LocalDateTime pickupSlot) { this.pickupSlot = pickupSlot; }

    public String getCollectionLocation() { return collectionLocation; }
    public void setCollectionLocation(String collectionLocation) { this.collectionLocation = collectionLocation; }

    public String getScheduleNotes() { return scheduleNotes; }
    public void setScheduleNotes(String scheduleNotes) { this.scheduleNotes = scheduleNotes; }

    public boolean isSupplierConfirmed() { return supplierConfirmed; }
    public void setSupplierConfirmed(boolean supplierConfirmed) { this.supplierConfirmed = supplierConfirmed; }

    public BigDecimal getSupplierConfirmedQty() { return supplierConfirmedQty; }
    public void setSupplierConfirmedQty(BigDecimal supplierConfirmedQty) { this.supplierConfirmedQty = supplierConfirmedQty; }

    public LocalDateTime getSupplierConfirmedAt() { return supplierConfirmedAt; }
    public void setSupplierConfirmedAt(LocalDateTime supplierConfirmedAt) { this.supplierConfirmedAt = supplierConfirmedAt; }

    public boolean isBuyerConfirmed() { return buyerConfirmed; }
    public void setBuyerConfirmed(boolean buyerConfirmed) { this.buyerConfirmed = buyerConfirmed; }

    public BigDecimal getBuyerConfirmedQty() { return buyerConfirmedQty; }
    public void setBuyerConfirmedQty(BigDecimal buyerConfirmedQty) { this.buyerConfirmedQty = buyerConfirmedQty; }

    public LocalDateTime getBuyerConfirmedAt() { return buyerConfirmedAt; }
    public void setBuyerConfirmedAt(LocalDateTime buyerConfirmedAt) { this.buyerConfirmedAt = buyerConfirmedAt; }

    public BigDecimal getVerifiedQty() { return verifiedQty; }
    public void setVerifiedQty(BigDecimal verifiedQty) { this.verifiedQty = verifiedQty; }

    public ExchangeStatus getStatus() { return status; }
    public void setStatus(ExchangeStatus status) { this.status = status; }

    public DeliveryTrackingStatus getTrackingStatus() {
        return trackingStatus != null ? trackingStatus : DeliveryTrackingStatus.ACCEPTED;
    }
    public void setTrackingStatus(DeliveryTrackingStatus trackingStatus) {
        this.trackingStatus = trackingStatus;
        this.trackingUpdatedAt = Instant.now();
    }

    public FulfillmentMode getFulfillmentMode() {
        return fulfillmentMode != null ? fulfillmentMode : FulfillmentMode.LOCAL_COLLECTION;
    }
    public void setFulfillmentMode(FulfillmentMode fulfillmentMode) { this.fulfillmentMode = fulfillmentMode; }

    public String getCarrierName() { return carrierName; }
    public void setCarrierName(String carrierName) { this.carrierName = carrierName; }

    public String getTrackingReference() { return trackingReference; }
    public void setTrackingReference(String trackingReference) { this.trackingReference = trackingReference; }

    public Instant getTrackingUpdatedAt() { return trackingUpdatedAt; }
    public void setTrackingUpdatedAt(Instant trackingUpdatedAt) { this.trackingUpdatedAt = trackingUpdatedAt; }

    public int getScheduleVersion() { return scheduleVersion != null ? scheduleVersion : 0; }
    public void setScheduleVersion(Integer scheduleVersion) { this.scheduleVersion = scheduleVersion; }

    public Instant getOtpVerifiedAt() { return otpVerifiedAt; }
    public void setOtpVerifiedAt(Instant otpVerifiedAt) { this.otpVerifiedAt = otpVerifiedAt; }

    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }

    public String getDisputePhotoUrl() { return disputePhotoUrl; }
    public void setDisputePhotoUrl(String disputePhotoUrl) { this.disputePhotoUrl = disputePhotoUrl; }

    public String getDisputeReason() { return disputeReason; }
    public void setDisputeReason(String disputeReason) { this.disputeReason = disputeReason; }

    public String getDisputeNotes() { return disputeNotes; }
    public void setDisputeNotes(String disputeNotes) { this.disputeNotes = disputeNotes; }

    public Instant getDisputeRaisedAt() { return disputeRaisedAt; }
    public void setDisputeRaisedAt(Instant disputeRaisedAt) { this.disputeRaisedAt = disputeRaisedAt; }

    public Instant getVerifierIntimatedAt() { return verifierIntimatedAt; }
    public void setVerifierIntimatedAt(Instant verifierIntimatedAt) { this.verifierIntimatedAt = verifierIntimatedAt; }

    public String getVerifierIntimationMessage() { return verifierIntimationMessage; }
    public void setVerifierIntimationMessage(String verifierIntimationMessage) { this.verifierIntimationMessage = verifierIntimationMessage; }

    public String getVerifierRequestedResolution() { return verifierRequestedResolution; }
    public void setVerifierRequestedResolution(String verifierRequestedResolution) { this.verifierRequestedResolution = verifierRequestedResolution; }

    public String getSupplierDisputeResponse() { return supplierDisputeResponse; }
    public void setSupplierDisputeResponse(String supplierDisputeResponse) { this.supplierDisputeResponse = supplierDisputeResponse; }

    public String getSupplierDisputeAction() { return supplierDisputeAction; }
    public void setSupplierDisputeAction(String supplierDisputeAction) { this.supplierDisputeAction = supplierDisputeAction; }

    public Instant getSupplierRespondedAt() { return supplierRespondedAt; }
    public void setSupplierRespondedAt(Instant supplierRespondedAt) { this.supplierRespondedAt = supplierRespondedAt; }

    public int getDisputeEscalationLevel() { return disputeEscalationLevel; }
    public void setDisputeEscalationLevel(int disputeEscalationLevel) { this.disputeEscalationLevel = disputeEscalationLevel; }

    public boolean isManagementRefundIssued() { return managementRefundIssued; }
    public void setManagementRefundIssued(boolean managementRefundIssued) { this.managementRefundIssued = managementRefundIssued; }

    public BigDecimal getManagementRefundAmount() { return managementRefundAmount; }
    public void setManagementRefundAmount(BigDecimal managementRefundAmount) { this.managementRefundAmount = managementRefundAmount; }

    public Instant getManagementRefundAt() { return managementRefundAt; }
    public void setManagementRefundAt(Instant managementRefundAt) { this.managementRefundAt = managementRefundAt; }

    public HandoverProof getHandoverProof() { return handoverProof; }
    public void setHandoverProof(HandoverProof handoverProof) { this.handoverProof = handoverProof; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
