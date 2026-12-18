package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.Material;
import com.loopora.loopora_backend.entity.enums.MaterialStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MaterialRepository extends JpaRepository<Material, Long>, JpaSpecificationExecutor<Material> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM Material m WHERE m.id = :id")
    Optional<Material> findByIdForUpdate(@Param("id") Long id);

    List<Material> findBySupplierIdOrderByCreatedAtDesc(Long supplierId);

    long countBySupplierId(Long supplierId);

    long countBySupplierIdAndStatusIn(Long supplierId, List<MaterialStatus> statuses);

    long countByStatus(MaterialStatus status);
}
