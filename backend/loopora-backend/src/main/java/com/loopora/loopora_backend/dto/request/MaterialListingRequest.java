package com.loopora.loopora_backend.dto.request;

import com.loopora.loopora_backend.entity.enums.ConditionGrade;
import com.loopora.loopora_backend.entity.enums.MaterialCategory;
import com.loopora.loopora_backend.entity.enums.PricingMode;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record MaterialListingRequest(
        @NotBlank(message = "Material title is required")
        @Size(max = 180)
        String title,

        @NotNull(message = "Material category is required")
        MaterialCategory category,

        @NotBlank(message = "Description is required")
        String description,

        @NotBlank(message = "Composition is required")
        @Size(max = 255)
        String composition,

        @NotBlank(message = "Dimensions are required")
        @Size(max = 150)
        String dimensions,

        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.01", message = "Quantity must be positive")
        BigDecimal quantity,

        @NotBlank(message = "Unit is required")
        @Size(max = 40)
        String unit,

        @NotNull(message = "Condition grade is required")
        ConditionGrade conditionGrade,

        @NotBlank(message = "Pickup location is required")
        @Size(max = 180)
        String location,

        @Size(max = 100)
        String city,

        @Size(max = 30)
        String areaCode,

        Double latitude,

        Double longitude,

        LocalDate availabilityStart,

        LocalDate availabilityEnd,

        @NotBlank(message = "Pickup terms are required")
        String pickupTerms,

        List<String> imageUrls,

        PricingMode pricingMode,

        @DecimalMin(value = "0.00", message = "Price cannot be negative")
        BigDecimal unitPrice,

        @Size(max = 10)
        String currency,

        Boolean approximateLocationOnly
) {
    public MaterialListingRequest(
            String title,
            MaterialCategory category,
            String description,
            String composition,
            String dimensions,
            BigDecimal quantity,
            String unit,
            ConditionGrade conditionGrade,
            String location,
            String city,
            String areaCode,
            Double latitude,
            Double longitude,
            LocalDate availabilityStart,
            LocalDate availabilityEnd,
            String pickupTerms,
            List<String> imageUrls) {
        this(title, category, description, composition, dimensions, quantity, unit, conditionGrade,
                location, city, areaCode, latitude, longitude, availabilityStart, availabilityEnd,
                pickupTerms, imageUrls, PricingMode.FREE, null, "INR", Boolean.TRUE);
    }
}
