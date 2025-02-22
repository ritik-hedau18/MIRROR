package com.mirror.insight;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface InsightCardRepository extends JpaRepository<InsightCard, UUID> {
    List<InsightCard> findByUserIdAndIsReadFalseOrderByCreatedAtDesc(UUID userId);
    List<InsightCard> findByUserIdOrderByCreatedAtDesc(UUID userId);
}
