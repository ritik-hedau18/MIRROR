package com.mirror.journal;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface JournalRepository extends JpaRepository<JournalEntry, UUID> {
    List<JournalEntry> findByUserId(UUID userId);
    Optional<JournalEntry> findByUserIdAndJournalDate(UUID userId, LocalDate date);
    void deleteByUserId(UUID userId);
}

// minor tweak: update verification rules and configs
