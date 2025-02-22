CREATE TABLE journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  journal_date DATE NOT NULL,
  encrypted_text TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE emotion_vectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  journal_entry_id UUID REFERENCES journal_entries(id) ON DELETE CASCADE,
  journal_date DATE NOT NULL,
  energy DOUBLE PRECISION NOT NULL,
  anxiety DOUBLE PRECISION NOT NULL,
  focus DOUBLE PRECISION NOT NULL,
  social_engagement DOUBLE PRECISION NOT NULL,
  optimism DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_emotion_vectors_user_date ON emotion_vectors(user_id, journal_date);
