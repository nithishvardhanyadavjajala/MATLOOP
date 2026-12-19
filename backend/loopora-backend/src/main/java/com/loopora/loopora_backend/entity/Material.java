package com.loopora.loopora_backend.entity;

import com.loopora.loopora_backend.entity.enums.ConditionGrade;
import com.loopora.loopora_backend.entity.enums.MaterialCategory;
import com.loopora.loopora_backend.entity.enums.MaterialStatus;
import com.loopora.loopora_backend.entity.enums.PricingMode;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "materials", indexes = {
        @Index(name = "idx_materials_category", columnList = "category"),
        @Index(name = "idx_materials_condition", columnList = "condition_grade"),
        @Index(name = "idx_materials_status", columnList = "status"),
        @Index(name = "idx_materials_city", columnList = "city"),
        @Index(name = "idx_materials_supplier", columnList = "supplier_id"),
        @Index(name = "idx_materials_created", columnList = "created_at")
})
public class Material {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false, foreignKey = @ForeignKey(name = "fk_materials_supplier"))
    private User supplier;

    @Column(nullable = false, length = 180)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 60)
    private MaterialCategory category;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 255)
    private String composition;

    @Column(length = 150)
    private String dimensions;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity;

    @Column(name = "available_quantity", nullable = false, precision = 12, scale = 2)
    private BigDecimal availableQuantity;

    @Column(name = "reserved_quantity", nullable = false, precision = 12, scale = 2)
    private BigDecimal reservedQuantity = BigDecimal.ZERO;

    @Column(nullable = false, length = 40)
    private String unit;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition_grade", nullable = false, length = 40)
    private ConditionGrade conditionGrade;

    @Column(nullable = false, length = 180)
    private String location;

    @Column(length = 100)
    private String city;

    @Column(name = "area_code", length = 30)
    private String areaCode;

    private Double latitude;

    private Double longitude;

    @Column(name = "availability_start")
    private LocalDate availabilityStart;

    @Column(name = "availability_end")
    private LocalDate availabilityEnd;

    @Column(name = "pickup_terms", nullable = false, columnDefinition = "TEXT")
    private String pickupTerms;

    @Enumerated(EnumType.STRING)
    @Column(name = "pricing_mode", length = 24)
    private PricingMode pricingMode = PricingMode.FREE;

    @Column(name = "unit_price", precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(length = 10)
    private String currency = "INR";

    @Column(name = "approximate_location_only")
    private Boolean approximateLocationOnly = Boolean.TRUE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private MaterialStatus status = MaterialStatus.ACTIVE;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @OneToMany(mappedBy = "listing", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC, id ASC")
    private List<MaterialImage> images = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.availableQuantity == null) {
            this.availableQuantity = this.quantity;
        }
        if (this.reservedQuantity == null) {
            this.reservedQuantity = BigDecimal.ZERO;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getSupplier() { return supplier; }
    public void setSupplier(User supplier) { this.supplier = supplier; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public MaterialCategory getCategory() { return category; }
    public void setCategory(MaterialCategory category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getComposition() { return composition; }
    public void setComposition(String composition) { this.composition = composition; }

    public String getDimensions() { return dimensions; }
    public void setDimensions(String dimensions) { this.dimensions = dimensions; }

    public BigDecimal getQuantity() { return quantity; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }

    public BigDecimal getAvailableQuantity() { return availableQuantity; }
    public void setAvailableQuantity(BigDecimal availableQuantity) { this.availableQuantity = availableQuantity; }

    public BigDecimal getReservedQuantity() { return reservedQuantity; }
    public void setReservedQuantity(BigDecimal reservedQuantity) { this.reservedQuantity = reservedQuantity; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public ConditionGrade getConditionGrade() { return conditionGrade; }
    public void setConditionGrade(ConditionGrade conditionGrade) { this.conditionGrade = conditionGrade; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getAreaCode() { return areaCode; }
    public void setAreaCode(String areaCode) { this.areaCode = areaCode; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public LocalDate getAvailabilityStart() { return availabilityStart; }
    public void setAvailabilityStart(LocalDate availabilityStart) { this.availabilityStart = availabilityStart; }

    public LocalDate getAvailabilityEnd() { return availabilityEnd; }
    public void setAvailabilityEnd(LocalDate availabilityEnd) { this.availabilityEnd = availabilityEnd; }

    public String getPickupTerms() { return pickupTerms; }
    public void setPickupTerms(String pickupTerms) { this.pickupTerms = pickupTerms; }

    public PricingMode getPricingMode() { return pricingMode != null ? pricingMode : PricingMode.FREE; }
    public void setPricingMode(PricingMode pricingMode) { this.pricingMode = pricingMode != null ? pricingMode : PricingMode.FREE; }

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }

    public String getCurrency() { return currency != null && !currency.isBlank() ? currency : "INR"; }
    public void setCurrency(String currency) { this.currency = currency != null && !currency.isBlank() ? currency : "INR"; }

    public boolean isApproximateLocationOnly() { return approximateLocationOnly == null || approximateLocationOnly; }
    public void setApproximateLocationOnly(Boolean approximateLocationOnly) { this.approximateLocationOnly = approximateLocationOnly; }

    public MaterialStatus getStatus() { return status; }
    public void setStatus(MaterialStatus status) { this.status = status; }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }

    public List<MaterialImage> getImages() { return images; }
    public void setImages(List<MaterialImage> images) { this.images = images; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
