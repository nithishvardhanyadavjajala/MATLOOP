package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.dto.request.FlagListingDto;
import com.loopora.loopora_backend.dto.request.MaterialListingRequest;
import com.loopora.loopora_backend.dto.response.ListingFlagResponse;
import com.loopora.loopora_backend.dto.response.MaterialResponse;
import com.loopora.loopora_backend.dto.response.OperationResponse;
import com.loopora.loopora_backend.dto.response.PagedResponse;
import com.loopora.loopora_backend.entity.enums.ConditionGrade;
import com.loopora.loopora_backend.entity.enums.MaterialCategory;
import com.loopora.loopora_backend.entity.enums.MaterialStatus;
import com.loopora.loopora_backend.security.SecurityUtils;
import com.loopora.loopora_backend.service.MaterialService;
import com.loopora.loopora_backend.service.ModerationAndVerificationService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/material-listings")
public class MaterialController {

    private final MaterialService materialService;
    private final ModerationAndVerificationService moderationService;
    private final SecurityUtils securityUtils;

    public MaterialController(
            MaterialService materialService,
            ModerationAndVerificationService moderationService,
            SecurityUtils securityUtils) {
        this.materialService = materialService;
        this.moderationService = moderationService;
        this.securityUtils = securityUtils;
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPPLIER')")
    public ResponseEntity<MaterialResponse> createListing(@Valid @RequestBody MaterialListingRequest request) {
        Long supplierId = securityUtils.getCurrentUser().getId();
        return ResponseEntity.status(HttpStatus.CREATED).body(materialService.createListing(supplierId, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPPLIER')")
    public ResponseEntity<MaterialResponse> updateListing(
            @PathVariable Long id,
            @Valid @RequestBody MaterialListingRequest request) {
        Long supplierId = securityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(materialService.updateListing(supplierId, id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPPLIER')")
    public ResponseEntity<OperationResponse> archiveListing(@PathVariable Long id) {
        Long supplierId = securityUtils.getCurrentUser().getId();
        materialService.archiveListing(supplierId, id);
        return ResponseEntity.ok(new OperationResponse(id, "ARCHIVED", "Material listing archived"));
    }

    @PostMapping(value = "/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('SUPPLIER')")
    public ResponseEntity<MaterialResponse> uploadImages(
            @PathVariable Long id,
            @RequestPart("files") List<MultipartFile> files) {
        Long supplierId = securityUtils.getCurrentUser().getId();
        return ResponseEntity.status(HttpStatus.CREATED).body(materialService.uploadImages(supplierId, id, files));
    }

    @GetMapping
    public ResponseEntity<PagedResponse<MaterialResponse>> searchListings(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) MaterialCategory category,
            @RequestParam(required = false) ConditionGrade condition,
            @RequestParam(required = false) BigDecimal minQty,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String areaCode,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate availableBefore,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate pickupDate,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double maxDistanceKm,
            @RequestParam(required = false) MaterialStatus status,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return ResponseEntity.ok(PagedResponse.from(materialService.searchListings(
                q, category, condition, minQty, city, areaCode, availableBefore, pickupDate,
                lat, lng, maxDistanceKm, status, sort, page, size)));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('SUPPLIER')")
    public ResponseEntity<List<MaterialResponse>> getMyListings() {
        return ResponseEntity.ok(materialService.getSupplierListings(securityUtils.getCurrentUser().getId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<MaterialResponse> getListingById(@PathVariable Long id) {
        return ResponseEntity.ok(materialService.getListingById(id));
    }

    @PostMapping("/{id}/flags")
    public ResponseEntity<ListingFlagResponse> flagListing(
            @PathVariable Long id,
            @Valid @RequestBody FlagListingDto dto) {
        Long reporterId = securityUtils.getCurrentUser().getId();
        return ResponseEntity.status(HttpStatus.CREATED).body(moderationService.flagListing(reporterId, id, dto));
    }
}
