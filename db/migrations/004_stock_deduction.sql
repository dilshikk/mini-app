-- Автосписание остатков: заказ списывает штуки из product_overrides той же транзакцией.
-- Отметка нужна, чтобы при отмене вернуть остаток только тем заказам, которые его списали
-- (заказы до этой миграции ничего не списывали).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_reserved boolean NOT NULL DEFAULT false;
