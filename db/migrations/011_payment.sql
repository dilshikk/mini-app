-- Способ и статус оплаты, чек перевода на карту (задача #40).
-- Старые заказы получают 'cash' и 'pending': раньше оплата была только при получении.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cash';
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_valid;
-- Payme и Click (#41) добавят свои значения, пересоздав это ограничение
ALTER TABLE orders ADD CONSTRAINT orders_payment_method_valid
  CHECK (payment_method IN ('cash', 'card_transfer'));

-- pending — ждём оплату, receipt_sent — чек на проверке, paid — оплачен, rejected — перевод не найден
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending';
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_status_valid;
ALTER TABLE orders ADD CONSTRAINT orders_payment_status_valid
  CHECK (payment_status IN ('pending', 'receipt_sent', 'paid', 'rejected'));

-- Фото чека хранит Telegram (отправлено в группу менеджеров), в базе только file_id
ALTER TABLE orders ADD COLUMN IF NOT EXISTS receipt_file_id text;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_receipt_file_id_length;
ALTER TABLE orders ADD CONSTRAINT orders_receipt_file_id_length
  CHECK (receipt_file_id IS NULL OR char_length(receipt_file_id) BETWEEN 1 AND 256);

-- Перевод на карту без чека не принимаем
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_transfer_has_receipt;
ALTER TABLE orders ADD CONSTRAINT orders_transfer_has_receipt
  CHECK (payment_method <> 'card_transfer' OR receipt_file_id IS NOT NULL);

-- Кто и когда последним отметил оплату
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_changed_by bigint;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_changed_at timestamptz;
