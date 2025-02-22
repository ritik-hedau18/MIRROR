package com.mirror.journal;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "emotion_vectors")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmotionVector {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "journal_entry_id")
    private UUID journalEntryId;

    @Column(name = "journal_date", nullable = false)
    private LocalDate journalDate;

    @Column(nullable = false)
    private double energy;

    @Column(nullable = false)
    private double anxiety;

    @Column(nullable = false)
    private double focus;

    @Column(name = "social_engagement", nullable = false)
    private double socialEngagement;

    @Column(nullable = false)
    private double optimism;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}

// minor tweak: update verification rules and configs
