package com.mirror.report;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "weekly_reports")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class WeeklyReport {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "report_week", nullable = false)
    private LocalDate reportWeek; // Representing the start or end of the week

    @Column(name = "content_text", nullable = false, columnDefinition = "TEXT")
    private String contentText; // Markdown formatted report content

    @Column(name = "pdf_path", length = 500)
    private String pdfPath; // Local path to generated PDF report

    @Column(name = "generated_at", insertable = false, updatable = false)
    private LocalDateTime generatedAt;
}

// minor tweak: update verification rules and configs
