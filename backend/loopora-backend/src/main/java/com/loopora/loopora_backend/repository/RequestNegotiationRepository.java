package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.RequestNegotiation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RequestNegotiationRepository extends JpaRepository<RequestNegotiation, Long> {
    List<RequestNegotiation> findByRequestIdOrderByCreatedAtAscIdAsc(Long requestId);
}
