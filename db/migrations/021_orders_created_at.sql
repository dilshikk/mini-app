-- Сводка продаж (задача #74): заказы за период выбираются по created_at.
-- Индекс (status, created_at) из 001 не подходит: сводка берёт все статусы, кроме «отменён».
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at);
