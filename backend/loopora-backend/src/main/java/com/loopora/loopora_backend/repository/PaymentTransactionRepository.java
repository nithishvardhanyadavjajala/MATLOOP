package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    Optional<PaymentTransaction> findByStripePaymentIntentId(String stripePaymentIntentId);
    List<PaymentTransaction> findByExchangeIdOrderByCreatedAtDesc(Long exchangeId);
    List<PaymentTransaction> findByDirectExchangeIdOrderByCreatedAtDesc(Long directExchangeId);
}
