package com.mirror.behavioral;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface BehavioralEventRepository extends JpaRepository<BehavioralEvent, UUID> {
    List<BehavioralEvent> findByUserIdAndEventDateBetween(UUID userId, LocalDate startDate, LocalDate endDate);
    List<BehavioralEvent> findByUserId(UUID userId);
    void deleteByUserId(UUID userId);
}
