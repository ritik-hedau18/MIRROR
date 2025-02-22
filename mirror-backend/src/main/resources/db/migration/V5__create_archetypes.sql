CREATE TABLE behavioral_archetypes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chronotype_score DOUBLE PRECISION NOT NULL,
  social_recharge_score DOUBLE PRECISION NOT NULL,
  work_intensity_cycle_days DOUBLE PRECISION NOT NULL,
  stress_signature_json JSONB DEFAULT '{}'::jsonb,
  computed_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX idx_behavioral_archetypes_user ON behavioral_archetypes(user_id);
