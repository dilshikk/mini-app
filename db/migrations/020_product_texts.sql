-- Название и описание товаров из src/data/catalog.ts, изменённые в админке (без деплоя).
-- Строка есть — магазин показывает её текст; строки нет — текст из кода («Как в каталоге» удаляет строку).
-- Свои товары из админки (задача #6) здесь не хранятся: их тексты — в custom_products.
-- Заказы хранят название на момент покупки, поэтому правка текста их не меняет.
-- Поля проверяются в коде (src/lib/product-texts.ts); CHECK здесь — последняя защита.
CREATE TABLE IF NOT EXISTS product_texts (
  product_id text PRIMARY KEY,
  name_ru text NOT NULL CHECK (char_length(name_ru) BETWEEN 1 AND 120),
  name_uz text NOT NULL CHECK (char_length(name_uz) BETWEEN 1 AND 120),
  desc_ru text NOT NULL DEFAULT '' CHECK (char_length(desc_ru) <= 1000),
  desc_uz text NOT NULL DEFAULT '' CHECK (char_length(desc_uz) <= 1000),
  updated_by bigint,
  updated_at timestamptz NOT NULL DEFAULT now()
);
