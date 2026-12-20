// Заголовки безопасности для next.config.js.
// Отдельный модуль, чтобы правила можно было проверить тестом без сборки Next.

// Telegram Web (web.telegram.org) открывает мини-приложение во фрейме,
// поэтому встраивание запрещено всем, кроме Telegram.
const SHOP_FRAME_ANCESTORS = "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org";

const COMMON = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Меню не нужны камера, микрофон и геолокация
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {Array<{ source: string; headers: Array<{ key: string; value: string }> }>} */
const securityHeaders = [
  { source: '/:path*', headers: [...COMMON, { key: 'Content-Security-Policy', value: SHOP_FRAME_ANCESTORS }] },
];

module.exports = { securityHeaders, SHOP_FRAME_ANCESTORS };
