package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.HandoverProof;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface HandoverProofRepository extends JpaRepository<HandoverProof, Long> {
    Optional<HandoverProof> findByExchangeId(Long exchangeId);
}
