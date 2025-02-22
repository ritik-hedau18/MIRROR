package com.mirror.behavioral;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "behavioral_events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class BehavioralEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "source_type", nullable = false, length = 20)
    private String sourceType;

    @Column(name = "event_date", nullable = false)
    @JsonAlias("date")
    private LocalDate eventDate;

    @Column(name = "event_hour", nullable = false)
    @JsonAlias("hour")
    private short eventHour;

    @Column(name = "metric_key", nullable = false, length = 50)
    private String metricKey;

    @Column(name = "metric_value", nullable = false)
    private double metricValue;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}

// minor tweak: update verification rules and configs
