package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.ExchangeVerification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExchangeVerificationRepository extends JpaRepository<ExchangeVerification, Long> {
    List<ExchangeVerification> findByExchangeIdOrderByVerifiedAtDesc(Long exchangeId);
    List<ExchangeVerification> findAllByOrderByVerifiedAtDesc();
}
