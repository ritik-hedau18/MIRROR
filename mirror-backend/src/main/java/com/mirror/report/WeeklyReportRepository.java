package com.mirror.report;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WeeklyReportRepository extends JpaRepository<WeeklyReport, UUID> {
    List<WeeklyReport> findByUserIdOrderByReportWeekDesc(UUID userId);
    Optional<WeeklyReport> findByUserIdAndReportWeek(UUID userId, LocalDate reportWeek);
    Optional<WeeklyReport> findFirstByUserIdOrderByReportWeekDesc(UUID userId);
}
