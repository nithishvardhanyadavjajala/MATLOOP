package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.DeliveryOtp;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeliveryOtpRepository extends JpaRepository<DeliveryOtp, Long> {
    List<DeliveryOtp> findByExchangeIdAndUsedAtIsNullAndInvalidatedAtIsNull(Long exchangeId);
    Optional<DeliveryOtp> findTopByExchangeIdOrderByCreatedAtDesc(Long exchangeId);
}
