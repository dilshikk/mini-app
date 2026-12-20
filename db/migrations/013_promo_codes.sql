-- Промокоды (задача #39).
-- code хранится в верхнем регистре (normalizePromoCode), уникальность — без учёта регистра.
-- type: percent — value в процентах (1–100), fixed — value в сумах.
-- Скидка применяется только к товарам, доставка оплачивается полностью.
-- usage_limit NULL — без ограничений, expires_at NULL — бессрочно.
-- promo_codes_usage_valid не даёт счётчику превысить лимит даже при параллельных заказах:
-- счётчик увеличивается в транзакции заказа (promoUseQuery), и нарушение откатывает весь заказ.
CREATE TABLE IF NOT EXISTS promo_codes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL CHECK (code ~ '^[A-Z0-9_-]{3,32}$'),
  type text NOT NULL CHECK (type IN ('percent', 'fixed')),
  value bigint NOT NULL CHECK (value > 0),
  min_total bigint NOT NULL DEFAULT 0 CHECK (min_total >= 0),
  expires_at timestamptz,
  usage_limit integer CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_by bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT promo_codes_percent_range CHECK (type <> 'percent' OR value <= 100),
  CONSTRAINT promo_codes_usage_valid CHECK (used_count >= 0 AND (usage_limit IS NULL OR used_count <= usage_limit))
);

CREATE UNIQUE INDEX IF NOT EXISTS promo_codes_code_unique ON promo_codes (lower(code));

-- Скидка в заказе. orders.total = товары + доставка - скидка. У старых заказов скидка 0.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS promo_code text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount bigint NOT NULL DEFAULT 0 CHECK (discount >= 0);
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_discount_has_code;
ALTER TABLE orders ADD CONSTRAINT orders_discount_has_code CHECK (discount = 0 OR promo_code IS NOT NULL);
