package com.mirror.archetype;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "behavioral_archetypes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class BehavioralArchetype {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "user_id", unique = true, nullable = false)
    private UUID userId;

    @Column(name = "chronotype_score", nullable = false)
    private double chronotypeScore; // 0.0 (Night Owl) to 100.0 (Morning Lark)

    @Column(name = "social_recharge_score", nullable = false)
    private double socialRechargeScore; // 0.0 (Introvert/Drained) to 100.0 (Extrovert/Recharged)

    @Column(name = "work_intensity_cycle_days", nullable = false)
    private double workIntensityCycleDays; // Average consecutive high-activity days

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "stress_signature_json", columnDefinition = "jsonb")
    private Map<String, Object> stressSignatureJson; // Map of behaviors correlated with high anxiety

    @Column(name = "computed_at", insertable = false, updatable = false)
    private LocalDateTime computedAt;
}
