package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.MaterialRequest;
import com.loopora.loopora_backend.entity.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaterialRequestRepository extends JpaRepository<MaterialRequest, Long> {
    List<MaterialRequest> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
    List<MaterialRequest> findByListingSupplierIdOrderByCreatedAtDesc(Long supplierId);
    List<MaterialRequest> findByBuyerIdOrListingSupplierIdOrderByCreatedAtDesc(Long buyerId, Long supplierId);
    List<MaterialRequest> findAllByOrderByCreatedAtDesc();
    long countByListingSupplierId(Long supplierId);
    long countByListingSupplierIdAndStatusIn(Long supplierId, List<RequestStatus> statuses);
    long countByBuyerId(Long buyerId);
    long countByBuyerIdAndStatusIn(Long buyerId, List<RequestStatus> statuses);
    boolean existsByBuyerIdAndListingIdAndStatusIn(Long buyerId, Long listingId, List<RequestStatus> statuses);
}
