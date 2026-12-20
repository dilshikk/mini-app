-- Редактирование профиля (задача #27): имя, которое покупатель указал сам.
-- first_name/last_name по-прежнему обновляются из Telegram при каждом сообщении боту,
-- поэтому своё имя хранится отдельно и не затирается.
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name text
  CHECK (display_name IS NULL OR char_length(display_name) <= 64);
