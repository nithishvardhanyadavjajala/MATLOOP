package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.Exchange;
import com.loopora.loopora_backend.entity.enums.ExchangeStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ExchangeRepository extends JpaRepository<Exchange, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Exchange e WHERE e.id = :id")
    Optional<Exchange> findByIdForUpdate(@Param("id") Long id);

    List<Exchange> findBySupplierIdOrderByCreatedAtDesc(Long supplierId);
    List<Exchange> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
    List<Exchange> findBySupplierIdOrBuyerIdOrderByCreatedAtDesc(Long supplierId, Long buyerId);
    List<Exchange> findAllByOrderByCreatedAtDesc();
    List<Exchange> findByStatusInOrderByCreatedAtDesc(List<ExchangeStatus> statuses);
    Optional<Exchange> findByRequestId(Long requestId);
    long countBySupplierIdAndStatus(Long supplierId, ExchangeStatus status);
    long countByBuyerIdAndStatus(Long buyerId, ExchangeStatus status);
    long countByStatus(ExchangeStatus status);
    boolean existsByListingIdAndStatusIn(Long listingId, List<ExchangeStatus> statuses);
}
