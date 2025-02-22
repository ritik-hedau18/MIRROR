package com.mirror.correlation;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "correlations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Correlation {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "signal_a", nullable = false, length = 50)
    private String signalA;

    @Column(name = "signal_b", nullable = false, length = 50)
    private String signalB;

    @Column(name = "pearson_r", nullable = false)
    private double pearsonR;

    @Column(name = "p_value", nullable = false)
    private double pValue;

    @Column(name = "window_days", nullable = false)
    private int windowDays;

    @Column(name = "lag_days")
    private int lagDays;

    @Column(name = "computed_at", insertable = false, updatable = false)
    private LocalDateTime computedAt;

    @Column(name = "is_significant")
    private boolean isSignificant;

    @Column(name = "is_active")
    private boolean isActive;
// minor tweak: configuration check updates
// minor tweak: configuration check updates
}
