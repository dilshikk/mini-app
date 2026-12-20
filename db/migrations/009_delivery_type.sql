-- Самовывоз или доставка (задача #36).
-- Старые заказы получают 'delivery': адрес у них уже заполнен, проверка проходит.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_type text NOT NULL DEFAULT 'delivery'
  CHECK (delivery_type IN ('pickup', 'delivery'));

-- Адрес нужен только для доставки; при самовывозе — NULL (адрес точки берётся из настроек)
ALTER TABLE orders ALTER COLUMN address DROP NOT NULL;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_address_for_delivery;
ALTER TABLE orders ADD CONSTRAINT orders_address_for_delivery
  CHECK (delivery_type = 'pickup' OR char_length(coalesce(address, '')) >= 1);
