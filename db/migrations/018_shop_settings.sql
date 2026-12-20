-- Настройки магазина из админки (раздел «Настройки»): часы работы, минимальный заказ,
-- адрес самовывоза и реквизиты для перевода на карту.
-- Одна строка (id = 1), данные — JSON. Проверяются в коде (parseShopSettings в src/lib/shop-settings.ts).
-- Пока строки нет, действуют значения из .env и из кода — как до этой миграции.
CREATE TABLE IF NOT EXISTS shop_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  data jsonb NOT NULL,
  updated_by bigint,
  updated_at timestamptz NOT NULL DEFAULT now()
);
