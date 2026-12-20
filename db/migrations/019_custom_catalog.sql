-- Свои товары и категории из админки (задача #6) поверх src/data/catalog.ts.
-- Цена и остаток при создании — «значения из каталога» для такого товара; дальше они меняются
-- обычными правками в product_overrides, как у товаров из кода («Как в каталоге» вернёт их).
-- Удаления нет: заказы ссылаются на id товара, поэтому товар и категорию можно только скрыть.
-- Поля проверяются в коде (src/lib/custom-catalog.ts); CHECK здесь — последняя защита.
CREATE TABLE IF NOT EXISTS custom_categories (
  slug text PRIMARY KEY CHECK (slug ~ '^cat-[a-z0-9]{6,12}$'),
  title_ru text NOT NULL CHECK (char_length(title_ru) BETWEEN 1 AND 60),
  title_uz text NOT NULL CHECK (char_length(title_uz) BETWEEN 1 AND 60),
  hidden boolean NOT NULL DEFAULT false,
  created_by bigint,
  updated_by bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- category — slug категории из кода или из custom_categories, поэтому без внешнего ключа
CREATE TABLE IF NOT EXISTS custom_products (
  id text PRIMARY KEY CHECK (id ~ '^c-[a-z0-9]{6,12}$'),
  category text NOT NULL,
  name_ru text NOT NULL CHECK (char_length(name_ru) BETWEEN 1 AND 120),
  name_uz text NOT NULL CHECK (char_length(name_uz) BETWEEN 1 AND 120),
  desc_ru text NOT NULL DEFAULT '' CHECK (char_length(desc_ru) <= 1000),
  desc_uz text NOT NULL DEFAULT '' CHECK (char_length(desc_uz) <= 1000),
  volume text CHECK (volume IS NULL OR char_length(volume) BETWEEN 1 AND 20),
  pack_size int NOT NULL CHECK (pack_size BETWEEN 1 AND 100000),
  price bigint NOT NULL CHECK (price > 0 AND price <= 1000000000),
  stock int NOT NULL CHECK (stock >= 0 AND stock <= 100000000),
  hidden boolean NOT NULL DEFAULT false,
  created_by bigint,
  updated_by bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS custom_products_category_idx ON custom_products (category);
