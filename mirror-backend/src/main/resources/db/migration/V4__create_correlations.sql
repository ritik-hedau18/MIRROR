CREATE TABLE correlations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  signal_a VARCHAR(50) NOT NULL,
  signal_b VARCHAR(50) NOT NULL,
  pearson_r DOUBLE PRECISION NOT NULL,
  p_value DOUBLE PRECISION NOT NULL,
  window_days INTEGER NOT NULL,
  lag_days INTEGER DEFAULT 0,
  computed_at TIMESTAMP DEFAULT NOW(),
  is_significant BOOLEAN DEFAULT TRUE,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_correlations_user ON correlations(user_id, is_active);
