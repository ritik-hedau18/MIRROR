package com.mirror.journal;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface EmotionVectorRepository extends JpaRepository<EmotionVector, UUID> {
    List<EmotionVector> findByUserIdOrderByJournalDateAsc(UUID userId);
    List<EmotionVector> findByUserIdAndJournalDateBetween(UUID userId, LocalDate start, LocalDate end);
    Optional<EmotionVector> findByUserIdAndJournalDate(UUID userId, LocalDate date);
    void deleteByUserId(UUID userId);
}

// minor tweak: update verification rules and configs
