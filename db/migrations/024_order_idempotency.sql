-- Защита от двойной отправки заказа (задача #102).
-- client_request_id — id попытки оформления, который форма создаёт один раз (crypto.randomUUID).
-- Повтор того же запроса (двойное нажатие, повтор при плохой связи) находит уже сохранённый заказ.
-- Уникальный индекс закрывает гонку двух одновременных запросов: второй откатывается целиком,
-- вместе со списанием остатков и счётчиком промокода. Старые заказы без id в индекс не попадают.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS client_request_id text;

CREATE UNIQUE INDEX IF NOT EXISTS orders_client_request_idx ON orders (telegram_id, client_request_id)
  WHERE client_request_id IS NOT NULL;
