package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.MaterialImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaterialImageRepository extends JpaRepository<MaterialImage, Long> {
    List<MaterialImage> findByListingIdOrderByDisplayOrderAscIdAsc(Long listingId);
    void deleteByListingId(Long listingId);
}
