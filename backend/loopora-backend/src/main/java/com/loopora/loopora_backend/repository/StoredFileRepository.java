package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.StoredFileEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StoredFileRepository extends JpaRepository<StoredFileEntity, Long> {
    Optional<StoredFileEntity> findByFileKey(String fileKey);
    boolean existsByFileKey(String fileKey);
}
