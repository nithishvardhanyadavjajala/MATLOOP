package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.Exchange;
import com.loopora.loopora_backend.entity.enums.ExchangeStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExchangeRepository extends JpaRepository<Exchange, Long> {
    List<Exchange> findBySupplierIdOrderByCreatedAtDesc(Long supplierId);
    List<Exchange> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
    List<Exchange> findAllByOrderByCreatedAtDesc();
    List<Exchange> findByStatusInOrderByCreatedAtDesc(List<ExchangeStatus> statuses);
    Optional<Exchange> findByRequestId(Long requestId);
    long countBySupplierIdAndStatus(Long supplierId, ExchangeStatus status);
    long countByBuyerIdAndStatus(Long buyerId, ExchangeStatus status);
    long countByStatus(ExchangeStatus status);
    boolean existsByListingIdAndStatusIn(Long listingId, List<ExchangeStatus> statuses);
}
