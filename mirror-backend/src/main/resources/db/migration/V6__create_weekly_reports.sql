CREATE TABLE weekly_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_week DATE NOT NULL,
  content_text TEXT NOT NULL,
  pdf_path VARCHAR(500),
  generated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, report_week)
);

CREATE INDEX idx_weekly_reports_user ON weekly_reports(user_id);

CREATE TABLE IF NOT EXISTS spring_ai_chat_memory (
  conversation_id VARCHAR(36) NOT NULL,
  content TEXT NOT NULL,
  type VARCHAR(10) NOT NULL,
  "timestamp" TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_spring_ai_chat_memory_conversation 
ON spring_ai_chat_memory(conversation_id, "timestamp");
