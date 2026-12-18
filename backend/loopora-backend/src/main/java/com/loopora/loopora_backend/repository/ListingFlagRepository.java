package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.ListingFlag;
import com.loopora.loopora_backend.entity.enums.FlagStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ListingFlagRepository extends JpaRepository<ListingFlag, Long> {
    List<ListingFlag> findAllByOrderByCreatedAtDesc();
    List<ListingFlag> findByStatusOrderByCreatedAtDesc(FlagStatus status);
    List<ListingFlag> findByReporterIdOrderByCreatedAtDesc(Long reporterId);
    List<ListingFlag> findByListingIdOrderByCreatedAtDesc(Long listingId);
    long countByStatus(FlagStatus status);
    boolean existsByListingIdAndStatusIn(Long listingId, List<FlagStatus> statuses);
}
