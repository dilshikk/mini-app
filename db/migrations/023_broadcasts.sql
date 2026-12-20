-- Рассылка покупателям из админки (задача #77).
-- bot_blocked_at — покупатель заблокировал бота (Telegram ответил 403): в следующих рассылках пропускается.
-- Сбрасывается, когда покупатель снова пишет боту.
ALTER TABLE users ADD COLUMN IF NOT EXISTS bot_blocked_at timestamptz;

-- Текст на двух языках (заполнен один — уходит всем на нём), необязательное фото (file_id Telegram),
-- кнопка: путь внутри мини-приложения ('' — главная магазина).
-- audience: 'all' — все покупатели бота, 'ordered' — только оформлявшие заказ; audience_lang — только этот язык.
-- Счётчики пересчитываются из broadcast_recipients после каждой части отправки.
CREATE TABLE IF NOT EXISTS broadcasts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  text_ru text NOT NULL DEFAULT '',
  text_uz text NOT NULL DEFAULT '',
  photo_file_id text,
  button_path text NOT NULL DEFAULT '',
  audience text NOT NULL CHECK (audience IN ('all', 'ordered')),
  audience_lang text CHECK (audience_lang IS NULL OR audience_lang IN ('ru', 'uz')),
  status text NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'done', 'stopped')),
  total integer NOT NULL DEFAULT 0,
  sent integer NOT NULL DEFAULT 0,
  blocked integer NOT NULL DEFAULT 0,
  failed integer NOT NULL DEFAULT 0,
  created_by bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  CHECK (text_ru <> '' OR text_uz <> '')
);

CREATE INDEX IF NOT EXISTS broadcasts_created_at_idx ON broadcasts (created_at DESC);

-- Одновременно идёт не больше одной рассылки
CREATE UNIQUE INDEX IF NOT EXISTS broadcasts_one_sending_idx ON broadcasts (status) WHERE status = 'sending';

-- Получатели фиксируются при запуске. result: NULL — ещё не отправлено, 'sent', 'blocked' (403), 'failed'.
-- claimed_at — часть взята в отправку: другой запуск её не возьмёт, пока отметка свежая.
CREATE TABLE IF NOT EXISTS broadcast_recipients (
  broadcast_id bigint NOT NULL REFERENCES broadcasts (id) ON DELETE CASCADE,
  telegram_id bigint NOT NULL,
  lang text NOT NULL CHECK (lang IN ('ru', 'uz')),
  result text CHECK (result IS NULL OR result IN ('sent', 'blocked', 'failed')),
  claimed_at timestamptz,
  sent_at timestamptz,
  PRIMARY KEY (broadcast_id, telegram_id)
);

CREATE INDEX IF NOT EXISTS broadcast_recipients_pending_idx ON broadcast_recipients (broadcast_id, telegram_id)
  WHERE result IS NULL;
