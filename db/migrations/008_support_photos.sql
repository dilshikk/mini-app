-- Фото в чате поддержки (задача #25).
-- Само фото хранит Telegram: в базе только file_id, который вернул sendPhoto в группу менеджеров
-- (или пришёл в апдейте, если покупатель прислал фото боту). Показ — через /api/support/photo.
ALTER TABLE support_messages ADD COLUMN IF NOT EXISTS photo_file_id text
  CHECK (photo_file_id IS NULL OR char_length(photo_file_id) BETWEEN 1 AND 256);

-- Текст может быть пустым, если есть фото
ALTER TABLE support_messages DROP CONSTRAINT IF EXISTS support_messages_body_check;
ALTER TABLE support_messages ADD CONSTRAINT support_messages_body_or_photo
  CHECK (char_length(body) <= 2000 AND (char_length(body) >= 1 OR photo_file_id IS NOT NULL));
