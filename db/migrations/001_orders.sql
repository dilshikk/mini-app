-- Покупатели, заказы и позиции заказов (задача #4).
-- Суммы — целые числа в сумах (bigint), без float.

CREATE TABLE IF NOT EXISTS users (
  telegram_id bigint PRIMARY KEY,
  first_name text,
  last_name text,
  username text,
  phone text,
  address text,
  lang text NOT NULL DEFAULT 'ru' CHECK (lang IN ('ru', 'uz')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL UNIQUE,
  telegram_id bigint REFERENCES users (telegram_id),
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'confirmed', 'delivering', 'done', 'cancelled')),
  customer_name text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  comment text,
  lang text NOT NULL CHECK (lang IN ('ru', 'uz')),
  total bigint NOT NULL CHECK (total >= 0),
  packs integer NOT NULL CHECK (packs > 0),
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orders_telegram_id_created_at_idx ON orders (telegram_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_at_idx ON orders (status, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id text NOT NULL,
  product_name text NOT NULL,
  packs integer NOT NULL CHECK (packs > 0),
  pack_size integer NOT NULL CHECK (pack_size > 0),
  pack_price bigint NOT NULL CHECK (pack_price >= 0),
  sum bigint NOT NULL CHECK (sum >= 0)
);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id);
