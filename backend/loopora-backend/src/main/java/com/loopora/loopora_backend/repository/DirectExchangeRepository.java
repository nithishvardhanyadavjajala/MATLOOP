package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.DirectExchange;
import com.loopora.loopora_backend.entity.enums.DirectExchangeStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DirectExchangeRepository extends JpaRepository<DirectExchange, Long> {
    List<DirectExchange> findByInitiatorIdOrReceiverIdOrderByCreatedAtDesc(Long initiatorId, Long receiverId);
    List<DirectExchange> findByStatusInOrderByCreatedAtDesc(List<DirectExchangeStatus> statuses);
    long countByStatus(DirectExchangeStatus status);
}
