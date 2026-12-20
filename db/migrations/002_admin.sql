-- Админка (задача «Дальше по плану» №1): правки товаров поверх каталога
-- и история смены статусов заказов.

-- Цена, старая цена и остаток товара, заданные в админке. Нет строки — действует каталог.
-- Скрывать товар нельзя (страницы товаров статические): вместо этого остаток 0.
CREATE TABLE IF NOT EXISTS product_overrides (
  product_id text PRIMARY KEY,
  price bigint NOT NULL CHECK (price > 0),
  old_price bigint,
  stock integer NOT NULL CHECK (stock >= 0),
  updated_by bigint,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (old_price IS NULL OR old_price > price)
);

CREATE TABLE IF NOT EXISTS order_status_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  from_status text NOT NULL,
  to_status text NOT NULL,
  changed_by bigint,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_status_history_order_id_idx ON order_status_history (order_id);

-- Список заказов в админке: фильтр по статусу и постраничная загрузка по id
CREATE INDEX IF NOT EXISTS orders_status_id_idx ON orders (status, id DESC);
