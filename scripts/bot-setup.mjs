#!/usr/bin/env node
// Подключает бота к сайту: вебхук, кнопка меню «Меню» и команда /start.
// Запуск на сервере после настройки .env: npm run bot:setup
// Повторный запуск безопасен (например, после смены домена).
import { existsSync } from 'node:fs';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file) && typeof process.loadEnvFile === 'function') process.loadEnvFile(file);
}

const { BOT_TOKEN, WEBAPP_URL, WEBHOOK_SECRET } = process.env;
const missing = Object.entries({ BOT_TOKEN, WEBAPP_URL, WEBHOOK_SECRET })
  .filter(([, value]) => !value)
  .map(([name]) => name);
if (missing.length > 0) {
  console.error(`Не заданы в .env: ${missing.join(', ')}`);
  process.exit(1);
}

const base = WEBAPP_URL.replace(/\/+$/, '');
if (!base.startsWith('https://')) {
  console.error('WEBAPP_URL должен начинаться с https:// — Telegram не открывает мини-приложения по http');
  process.exit(1);
}
// Требование Telegram к secret_token: 1–256 символов A-Z, a-z, 0-9, _ и -
if (!/^[A-Za-z0-9_-]{16,256}$/.test(WEBHOOK_SECRET)) {
  console.error('WEBHOOK_SECRET: от 16 латинских букв, цифр, _ или -. Пример генерации: openssl rand -hex 32');
  process.exit(1);
}

async function call(method, body = {}) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!json.ok) throw new Error(`${method}: ${json.description ?? `HTTP ${res.status}`}`);
  return json.result;
}

try {
  await call('setWebhook', {
    url: `${base}/api/bot`,
    secret_token: WEBHOOK_SECRET,
    allowed_updates: ['message'],
  });
  await call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Меню', web_app: { url: base } } });
  await call('setMyCommands', { commands: [{ command: 'start', description: 'Открыть меню' }] });
  await call('setMyCommands', { language_code: 'uz', commands: [{ command: 'start', description: 'Menyuni ochish' }] });

  const info = await call('getWebhookInfo');
  console.log(`Вебхук: ${info.url}`);
  console.log(`Кнопка меню «Меню»: ${base}`);
  if (info.last_error_message) console.log(`Последняя ошибка доставки: ${info.last_error_message}`);
  console.log('Готово. Откройте бота в Telegram и отправьте /start');
} catch (e) {
  console.error(`Ошибка настройки бота: ${e instanceof Error ? e.message : String(e)}`);
  process.exitCode = 1;
}
