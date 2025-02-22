CREATE TABLE behavioral_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type VARCHAR(20) NOT NULL,
  event_date DATE NOT NULL,
  event_hour SMALLINT NOT NULL CHECK (event_hour BETWEEN 0 AND 23),
  metric_key VARCHAR(50) NOT NULL,
  metric_value DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, source_type, event_date, event_hour, metric_key)
);

CREATE INDEX idx_behavioral_events_user_date ON behavioral_events(user_id, event_date);
