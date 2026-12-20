-- Фото товаров из админки (задача #52).
-- Само фото хранит Telegram (как фото поддержки, 008): в базе только file_id, который вернул sendPhoto
-- в служебный чат PRODUCT_PHOTOS_CHAT_ID (по умолчанию — ADMIN_CHAT_ID). Показ — через /api/product-photo/<id>.
-- Одно фото на товар: повторная загрузка заменяет file_id и сдвигает updated_at (версия для кэша).
CREATE TABLE IF NOT EXISTS product_photos (
  product_id text PRIMARY KEY,
  file_id text NOT NULL CHECK (char_length(file_id) BETWEEN 1 AND 256),
  updated_by bigint,
  updated_at timestamptz NOT NULL DEFAULT now()
);
