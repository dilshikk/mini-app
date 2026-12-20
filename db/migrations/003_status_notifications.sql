-- Уведомления покупателю при смене статуса заказа.
-- NULL — не отправляли (заказ не из Telegram или уведомление не нужно),
-- true — доставлено, false — не дошло (покупатель не запускал бота или заблокировал его).
ALTER TABLE order_status_history ADD COLUMN IF NOT EXISTS customer_notified boolean;
