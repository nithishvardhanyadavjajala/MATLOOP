package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.MaterialListingRequest;
import com.loopora.loopora_backend.dto.response.MaterialImageResponse;
import com.loopora.loopora_backend.dto.response.MaterialResponse;
import com.loopora.loopora_backend.entity.BusinessProfile;
import com.loopora.loopora_backend.entity.Material;
import com.loopora.loopora_backend.entity.MaterialImage;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class MaterialService {

    private static final List<String> PROHIBITED_TERMS = List.of(
            "hazardous", "toxic", "asbestos", "radioactive", "explosive",
            "biohazard", "medical waste", "chemical waste", "pesticide",
            "ammunition", "controlled substance", "lead paint", "mercury",
            "cyanide", "flammable solvent", "infectious waste"
    );

    private final MaterialRepository materialRepository;
    private final UserRepository userRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final ListingFlagRepository listingFlagRepository;
    private final ExchangeRepository exchangeRepository;
    private final FileStorageService fileStorageService;

    public MaterialService(
            MaterialRepository materialRepository,
            UserRepository userRepository,
            BusinessProfileRepository businessProfileRepository,
            ListingFlagRepository listingFlagRepository,
            ExchangeRepository exchangeRepository,
            FileStorageService fileStorageService) {
        this.materialRepository = materialRepository;
        this.userRepository = userRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.listingFlagRepository = listingFlagRepository;
        this.exchangeRepository = exchangeRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional
    public MaterialResponse createListing(Long supplierId, MaterialListingRequest req) {
        User supplier = userRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found"));
        if (supplier.getRole() != UserRole.SUPPLIER) {
            throw new ForbiddenOperationException("Only suppliers can create material listings");
        }

        validateSafetyAndDates(req);

        Material material = new Material();
        material.setSupplier(supplier);
        applyFields(material, req);
        material.setQuantity(req.quantity());
        material.setAvailableQuantity(req.quantity());
        material.setReservedQuantity(BigDecimal.ZERO);
        material.setStatus(MaterialStatus.ACTIVE);

        if (req.imageUrls() != null) {
            int order = 0;
            for (String url : req.imageUrls()) {
                if (url != null && !url.isBlank()) {
                    MaterialImage img = new MaterialImage();
                    img.setListing(material);
                    img.setFileUrl(url.trim());
                    img.setDisplayOrder(order++);
                    material.getImages().add(img);
                }
            }
        }

        material = materialRepository.save(material);
        return toResponse(material);
    }

    @Transactional
    public MaterialResponse updateListing(Long supplierId, Long listingId, MaterialListingRequest req) {
        Material material = materialRepository.findByIdForUpdate(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
        if (!material.getSupplier().getId().equals(supplierId)) {
            throw new ForbiddenOperationException("Only the owning supplier can modify this listing");
        }
        if (material.getStatus() == MaterialStatus.SUSPENDED || material.getStatus() == MaterialStatus.ARCHIVED) {
            throw new ConflictException("Suspended or archived listings cannot be edited");
        }

        boolean hasActiveCommitments = material.getReservedQuantity().compareTo(BigDecimal.ZERO) > 0
                || exchangeRepository.existsByListingIdAndStatusIn(listingId, List.of(
                ExchangeStatus.RESERVED, ExchangeStatus.SCHEDULED,
                ExchangeStatus.SUPPLIER_HANDED_OVER, ExchangeStatus.BUYER_COLLECTED,
                ExchangeStatus.DISPUTED));

        if (hasActiveCommitments) {
            throw new ConflictException("Cannot edit listing specs while material quantity is reserved or in an active exchange");
        }

        validateSafetyAndDates(req);
        applyFields(material, req);

        if (req.quantity().compareTo(material.getReservedQuantity()) < 0) {
            throw new ConflictException("Total quantity cannot be less than already reserved quantity");
        }
        material.setQuantity(req.quantity());
        material.setAvailableQuantity(req.quantity().subtract(material.getReservedQuantity()));

        if (req.imageUrls() != null) {
            material.getImages().clear();
            int order = 0;
            for (String url : req.imageUrls()) {
                if (url != null && !url.isBlank()) {
                    MaterialImage img = new MaterialImage();
                    img.setListing(material);
                    img.setFileUrl(url.trim());
                    img.setDisplayOrder(order++);
                    material.getImages().add(img);
                }
            }
        }

        material = materialRepository.save(material);
        return toResponse(material);
    }

    @Transactional
    public void archiveListing(Long supplierId, Long listingId) {
        Material material = materialRepository.findByIdForUpdate(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
        if (!material.getSupplier().getId().equals(supplierId)) {
            throw new ForbiddenOperationException("Only the owning supplier can archive this listing");
        }
        if (material.getReservedQuantity().compareTo(BigDecimal.ZERO) > 0) {
            throw new ConflictException("Cannot archive a listing with reserved quantities");
        }
        material.setStatus(MaterialStatus.ARCHIVED);
        materialRepository.save(material);
    }

    @Transactional
    public MaterialResponse uploadImages(Long supplierId, Long listingId, List<MultipartFile> files) {
        Material material = materialRepository.findById(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
        if (!material.getSupplier().getId().equals(supplierId)) {
            throw new ForbiddenOperationException("Only the owning supplier can upload images to this listing");
        }
        int order = material.getImages().size();
        for (MultipartFile file : files) {
            FileStorageService.StoredFile stored = fileStorageService.storeImage(file);
            MaterialImage img = new MaterialImage();
            img.setListing(material);
            img.setFileUrl(stored.url());
            img.setFileName(stored.originalName());
            img.setContentType(stored.contentType());
            img.setFileSize(stored.size());
            img.setDisplayOrder(order++);
            material.getImages().add(img);
        }
        material = materialRepository.save(material);
        return toResponse(material);
    }

    @Transactional(readOnly = true)
    public Page<MaterialResponse> searchListings(
            String q,
            MaterialCategory category,
            ConditionGrade condition,
            BigDecimal minQty,
            String city,
            String areaCode,
            LocalDate availableBefore,
            MaterialStatus status,
            String sortBy,
            int page,
            int size) {

        Sort sort = switch (sortBy != null ? sortBy.toLowerCase(Locale.ROOT) : "newest") {
            case "quantity_desc" -> Sort.by(Sort.Direction.DESC, "availableQuantity");
            case "quantity_asc" -> Sort.by(Sort.Direction.ASC, "availableQuantity");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50), sort);

        Specification<Material> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            } else {
                predicates.add(root.get("status").in(List.of(MaterialStatus.ACTIVE, MaterialStatus.PARTIALLY_RESERVED)));
                predicates.add(cb.greaterThan(root.get("availableQuantity"), BigDecimal.ZERO));
            }

            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("composition")), pattern),
                        cb.like(cb.lower(root.get("location")), pattern)
                ));
            }
            if (category != null) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (condition != null) {
                predicates.add(cb.equal(root.get("conditionGrade"), condition));
            }
            if (minQty != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("availableQuantity"), minQty));
            }
            if (city != null && !city.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("city")), "%" + city.trim().toLowerCase(Locale.ROOT) + "%"));
            }
            if (areaCode != null && !areaCode.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("areaCode")), areaCode.trim().toLowerCase(Locale.ROOT)));
            }
            if (availableBefore != null) {
                predicates.add(cb.or(
                        cb.isNull(root.get("availabilityStart")),
                        cb.lessThanOrEqualTo(root.get("availabilityStart"), availableBefore)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return materialRepository.findAll(spec, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public MaterialResponse getListingById(Long id) {
        Material material = materialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
        return toResponse(material);
    }

    @Transactional(readOnly = true)
    public List<MaterialResponse> getSupplierListings(Long supplierId) {
        return materialRepository.findBySupplierIdOrderByCreatedAtDesc(supplierId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private void validateSafetyAndDates(MaterialListingRequest req) {
        String combined = (req.title() + " " + req.description() + " " + req.composition()).toLowerCase(Locale.ROOT);
        for (String term : PROHIBITED_TERMS) {
            if (combined.contains(term)) {
                throw new BusinessValidationException(
                        "Prohibited, hazardous, or legally controlled materials are not permitted on ReLoop Market (matched: " + term + ")");
            }
        }
        if (req.availabilityStart() != null && req.availabilityEnd() != null
                && req.availabilityEnd().isBefore(req.availabilityStart())) {
            throw new BusinessValidationException("Availability end date cannot be before availability start date");
        }
    }

    private void applyFields(Material material, MaterialListingRequest req) {
        material.setTitle(req.title().trim());
        material.setCategory(req.category());
        material.setDescription(req.description().trim());
        material.setComposition(req.composition().trim());
        material.setDimensions(req.dimensions() != null ? req.dimensions().trim() : null);
        material.setUnit(req.unit().trim());
        material.setConditionGrade(req.conditionGrade());
        material.setLocation(req.location().trim());
        material.setCity(req.city() != null && !req.city().isBlank() ? req.city().trim() : extractCityFallback(req.location()));
        material.setAreaCode(req.areaCode() != null ? req.areaCode().trim() : null);
        material.setLatitude(req.latitude());
        material.setLongitude(req.longitude());
        material.setAvailabilityStart(req.availabilityStart());
        material.setAvailabilityEnd(req.availabilityEnd());
        material.setPickupTerms(req.pickupTerms().trim());
    }

    private String extractCityFallback(String location) {
        if (location == null) return null;
        String[] parts = location.split(",");
        return parts[parts.length - 1].trim();
    }

    public MaterialResponse toResponse(Material m) {
        BusinessProfile bp = businessProfileRepository.findByUserId(m.getSupplier().getId()).orElse(null);
        String orgName = bp != null ? bp.getOrganizationName() : m.getSupplier().getName();
        long openFlags = listingFlagRepository.findByListingIdOrderByCreatedAtDesc(m.getId())
                .stream()
                .filter(f -> f.getStatus() == FlagStatus.OPEN || f.getStatus() == FlagStatus.UNDER_REVIEW)
                .count();
        List<MaterialImageResponse> imageList = m.getImages().stream()
                .map(img -> new MaterialImageResponse(img.getId(), img.getFileUrl(), img.getFileName(), img.getDisplayOrder()))
                .toList();

        return new MaterialResponse(
                m.getId(),
                m.getSupplier().getId(),
                m.getSupplier().getName(),
                orgName,
                m.getTitle(),
                m.getCategory(),
                m.getDescription(),
                m.getComposition(),
                m.getDimensions(),
                m.getQuantity(),
                m.getAvailableQuantity(),
                m.getReservedQuantity(),
                m.getUnit(),
                m.getConditionGrade(),
                m.getLocation(),
                m.getCity(),
                m.getAreaCode(),
                m.getLatitude(),
                m.getLongitude(),
                m.getAvailabilityStart(),
                m.getAvailabilityEnd(),
                m.getPickupTerms(),
                m.getStatus(),
                imageList,
                openFlags,
                m.getCreatedAt(),
                m.getUpdatedAt()
        );
    }
}
