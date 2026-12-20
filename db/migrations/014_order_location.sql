-- Геолокация адреса доставки (задача #38). Необязательна: покупатель может вписать адрес вручную.
-- Координаты задаются парой и только в допустимых границах. У старых заказов и самовывоза — NULL.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS lat double precision;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS lng double precision;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_location_valid;
ALTER TABLE orders ADD CONSTRAINT orders_location_valid CHECK (
  (lat IS NULL AND lng IS NULL)
  OR (lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180 AND delivery_type = 'delivery')
);
