package com.mirror.correlation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface CorrelationRepository extends JpaRepository<Correlation, UUID> {
    List<Correlation> findByUserIdAndIsActiveTrue(UUID userId);

    @Modifying
    @Query("UPDATE Correlation c SET c.isActive = false WHERE c.userId = :userId AND c.windowDays = :windowDays")
    void deactivateOldCorrelations(UUID userId, int windowDays);

    void deleteByUserId(UUID userId);
}
