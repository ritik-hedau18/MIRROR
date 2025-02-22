package com.mirror.archetype;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface ArchetypeRepository extends JpaRepository<BehavioralArchetype, UUID> {
    Optional<BehavioralArchetype> findByUserId(UUID userId);
}
