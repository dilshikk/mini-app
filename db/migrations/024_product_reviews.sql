-- Отзывы и оценки товаров (задача #78).
-- Один отзыв на товар от покупателя (можно изменить). Оставить можно только по выполненному заказу
-- с этим товаром — проверяет сервер в запросе записи (submitReviewQuery), order_id — из какого заказа.
-- product_name — название на момент заказа, author_name — «Алишер К.» (полное имя не показываем).
-- body '' — оценка без текста. hidden — скрыт менеджером: не показывается и не входит в среднюю.
-- low_alerted_at — менеджерам уже сообщили об оценке 1–2 (один раз на отзыв).
CREATE TABLE IF NOT EXISTS product_reviews (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id text NOT NULL,
  telegram_id bigint NOT NULL REFERENCES users (telegram_id),
  order_id bigint NOT NULL REFERENCES orders (id),
  product_name text NOT NULL,
  author_name text NOT NULL DEFAULT '' CHECK (char_length(author_name) <= 64),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 1000),
  hidden boolean NOT NULL DEFAULT false,
  reply text CHECK (reply IS NULL OR (reply <> '' AND char_length(reply) <= 1000)),
  replied_by bigint,
  replied_at timestamptz,
  low_alerted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, telegram_id)
);

-- Карточка товара: последние видимые отзывы
CREATE INDEX IF NOT EXISTS product_reviews_product_created_idx ON product_reviews (product_id, created_at DESC)
  WHERE NOT hidden;
-- Лимит частоты записей покупателя
CREATE INDEX IF NOT EXISTS product_reviews_telegram_updated_idx ON product_reviews (telegram_id, updated_at DESC);

-- Сводка оценки по товару для каталога: пересчитывается в той же транзакции, что пишет или скрывает отзыв.
-- Средняя = rating_sum / reviews_count (только видимые отзывы).
CREATE TABLE IF NOT EXISTS product_ratings (
  product_id text PRIMARY KEY,
  reviews_count integer NOT NULL DEFAULT 0 CHECK (reviews_count >= 0),
  rating_sum integer NOT NULL DEFAULT 0 CHECK (rating_sum >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
