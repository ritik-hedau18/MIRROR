-- Alter spring_ai_chat_memory conversation_id length to support UUID + Date strings
ALTER TABLE spring_ai_chat_memory ALTER COLUMN conversation_id TYPE VARCHAR(255);
