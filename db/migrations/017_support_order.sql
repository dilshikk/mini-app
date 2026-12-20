-- Номер заказа в сообщении поддержки (задача #9).
-- Покупатель открывает чат со страницы заказа — первое сообщение помечается номером.
-- Сервер пишет номер, только если заказ принадлежит этому покупателю (ownOrderCode).
ALTER TABLE support_messages ADD COLUMN IF NOT EXISTS order_code text
  CHECK (order_code IS NULL OR order_code ~ '^[2-9A-HJ-NP-Z]{6}$');
