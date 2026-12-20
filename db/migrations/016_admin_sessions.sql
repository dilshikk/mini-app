-- Вход в админку из обычного браузера (задача #55).
-- Бот по команде /admin выдаёт одноразовую ссылку /admin/login?token=…; токен живёт 10 минут и срабатывает один раз.
-- Ссылка обменивается на cookie admin_session (30 дней). В базе только SHA-256 хэши — сами токены не хранятся.
CREATE TABLE IF NOT EXISTS admin_login_tokens (
  token_hash text PRIMARY KEY,
  telegram_id bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);

-- Не чаще одной ссылки в минуту на админа
CREATE INDEX IF NOT EXISTS admin_login_tokens_telegram_idx ON admin_login_tokens (telegram_id, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id_hash text PRIMARY KEY,
  telegram_id bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  user_agent text
);

-- /admin_logout закрывает все сессии админа
CREATE INDEX IF NOT EXISTS admin_sessions_telegram_idx ON admin_sessions (telegram_id);
