-- Вариант и стоимость доставки (задача #37).
-- orders.total = товары + доставка (итог к оплате). Сумма товаров = total - delivery_fee.
-- У старых заказов delivery_fee = 0, итог не меняется.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_option text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee bigint NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0);

-- Самовывоз — без варианта и бесплатно. Для доставки вариант не требуется на уровне базы,
-- иначе старые заказы не пройдут проверку; обязательность проверяет API.
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_delivery_option_consistent;
ALTER TABLE orders ADD CONSTRAINT orders_delivery_option_consistent CHECK (
  (delivery_type = 'pickup' AND delivery_option IS NULL AND delivery_fee = 0)
  OR delivery_type = 'delivery'
);

-- Итог не меньше стоимости доставки
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_total_covers_delivery;
ALTER TABLE orders ADD CONSTRAINT orders_total_covers_delivery CHECK (total >= delivery_fee);
