-- Предупреждение «товар заканчивается» (задача #75).
-- threshold — свой порог товара в упаковках (NULL — действует общий из «Настроек», shop_settings.data).
-- alerted — какое предупреждение уже отправлено: 'low' — «заканчивается», 'out' — «закончился», NULL — нет.
-- Отметка сбрасывается, когда остаток снова не ниже порога (отмена заказа, правка в админке).
CREATE TABLE IF NOT EXISTS product_stock_alerts (
  product_id text PRIMARY KEY,
  threshold integer CHECK (threshold IS NULL OR threshold > 0),
  alerted text CHECK (alerted IS NULL OR alerted IN ('low', 'out')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
