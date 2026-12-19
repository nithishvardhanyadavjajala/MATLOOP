package com.loopora.loopora_backend.entity;

import com.loopora.loopora_backend.entity.enums.DeliveryTrackingStatus;
import com.loopora.loopora_backend.entity.enums.FulfillmentMode;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "delivery_tracking_events", indexes = {
        @Index(name = "idx_tracking_exchange", columnList = "exchange_id,occurred_at")
})
public class DeliveryTrackingEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exchange_id", nullable = false, foreignKey = @ForeignKey(name = "fk_tracking_exchange"))
    private Exchange exchange;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private DeliveryTrackingStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "fulfillment_mode", nullable = false, length = 32)
    private FulfillmentMode fulfillmentMode = FulfillmentMode.LOCAL_COLLECTION;

    @Column(name = "carrier_name", length = 120)
    private String carrierName;

    @Column(name = "tracking_reference", length = 120)
    private String trackingReference;

    @Column(name = "location_note", length = 255)
    private String locationNote;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "updated_by_id", foreignKey = @ForeignKey(name = "fk_tracking_actor"))
    private User updatedBy;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    @PrePersist
    protected void onCreate() {
        if (this.occurredAt == null) {
            this.occurredAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public Exchange getExchange() { return exchange; }
    public void setExchange(Exchange exchange) { this.exchange = exchange; }
    public DeliveryTrackingStatus getStatus() { return status; }
    public void setStatus(DeliveryTrackingStatus status) { this.status = status; }
    public FulfillmentMode getFulfillmentMode() { return fulfillmentMode; }
    public void setFulfillmentMode(FulfillmentMode fulfillmentMode) { this.fulfillmentMode = fulfillmentMode; }
    public String getCarrierName() { return carrierName; }
    public void setCarrierName(String carrierName) { this.carrierName = carrierName; }
    public String getTrackingReference() { return trackingReference; }
    public void setTrackingReference(String trackingReference) { this.trackingReference = trackingReference; }
    public String getLocationNote() { return locationNote; }
    public void setLocationNote(String locationNote) { this.locationNote = locationNote; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public User getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(User updatedBy) { this.updatedBy = updatedBy; }
    public Instant getOccurredAt() { return occurredAt; }
    public void setOccurredAt(Instant occurredAt) { this.occurredAt = occurredAt; }
}
