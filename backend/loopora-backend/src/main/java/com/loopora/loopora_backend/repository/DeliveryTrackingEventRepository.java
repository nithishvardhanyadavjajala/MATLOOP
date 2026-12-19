package com.loopora.loopora_backend.repository;

import com.loopora.loopora_backend.entity.DeliveryTrackingEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeliveryTrackingEventRepository extends JpaRepository<DeliveryTrackingEvent, Long> {
    List<DeliveryTrackingEvent> findByExchangeIdOrderByOccurredAtDesc(Long exchangeId);
}
