-- Чат поддержки: покупатель пишет в мини-приложении, менеджер отвечает в админке.
-- Одна переписка на покупателя (telegram_id).

CREATE TABLE IF NOT EXISTS support_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  telegram_id bigint NOT NULL REFERENCES users (telegram_id),
  author text NOT NULL CHECK (author IN ('customer', 'manager')),
  manager_id bigint,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Последние сообщения переписки и счётчик для ограничения частоты
CREATE INDEX IF NOT EXISTS support_messages_telegram_id_id_idx ON support_messages (telegram_id, id DESC);

-- Сводка переписки для списка в админке: обновляется тем же запросом, что пишет сообщение
CREATE TABLE IF NOT EXISTS support_threads (
  telegram_id bigint PRIMARY KEY REFERENCES users (telegram_id),
  last_body text NOT NULL,
  last_author text NOT NULL CHECK (last_author IN ('customer', 'manager')),
  unread_by_manager integer NOT NULL DEFAULT 0 CHECK (unread_by_manager >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS support_threads_updated_at_idx ON support_threads (updated_at DESC);
