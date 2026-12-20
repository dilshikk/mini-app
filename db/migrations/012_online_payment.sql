-- Онлайн-оплата Payme и Click (задача #41).
-- Новые способы оплаты: пересоздаём ограничение из миграции 011
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_valid;
ALTER TABLE orders ADD CONSTRAINT orders_payment_method_valid
  CHECK (payment_method IN ('cash', 'card_transfer', 'payme', 'click'));

-- Транзакции платёжных систем. Повторное уведомление находит ту же строку (provider + external_id)
-- и не меняет заказ второй раз.
-- amount — в сумах, как orders.total (Payme присылает тийины, они делятся на 100).
-- state: 1 — создана (Payme) / подготовлена (Click), 2 — оплачена,
-- -1 — отменена до оплаты, -2 — отменена после оплаты (возврат).
-- *_time — миллисекунды Unix: в этих единицах их ждёт Payme; 0 — ещё не было.
CREATE TABLE IF NOT EXISTS payment_transactions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  provider text NOT NULL CHECK (provider IN ('payme', 'click')),
  external_id text NOT NULL CHECK (char_length(external_id) BETWEEN 1 AND 64),
  order_id bigint NOT NULL REFERENCES orders (id),
  amount bigint NOT NULL CHECK (amount > 0),
  state smallint NOT NULL CHECK (state IN (1, 2, -1, -2)),
  provider_time bigint,
  create_time bigint NOT NULL,
  perform_time bigint NOT NULL DEFAULT 0,
  cancel_time bigint NOT NULL DEFAULT 0,
  reason integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_transactions_external_unique UNIQUE (provider, external_id)
);

-- Заказ нельзя оплатить дважды, даже если уведомления придут одновременно
CREATE UNIQUE INDEX IF NOT EXISTS payment_transactions_one_paid ON payment_transactions (order_id) WHERE state = 2;

-- Payme: у заказа одна ожидающая транзакция
CREATE UNIQUE INDEX IF NOT EXISTS payment_transactions_payme_active
  ON payment_transactions (order_id) WHERE provider = 'payme' AND state = 1;

-- GetStatement у Payme выбирает транзакции по времени создания
CREATE INDEX IF NOT EXISTS payment_transactions_payme_create_time
  ON payment_transactions (create_time) WHERE provider = 'payme';
