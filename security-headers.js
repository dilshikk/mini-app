// Заголовки безопасности для next.config.js (#110).
// Отдельный модуль, чтобы правила можно было проверить тестом без сборки Next.
//
// Порядок правил важен: если два правила задают один и тот же заголовок,
// Next.js берёт значение из последнего. Поэтому строгие правила для админки
// идут после общих правил магазина.

// Telegram Web (web.telegram.org) открывает мини-приложение во фрейме,
// поэтому магазину нельзя запрещать встраивание полностью.
const SHOP_FRAME_ANCESTORS = "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org";

const COMMON = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Геолокация нужна кнопке «Отправить геолокацию» (#38), остальное магазину не нужно
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
];

// Админка входит по cookie (#55): встраивание в чужую страницу (clickjacking) запрещено
const ADMIN_FRAME = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
];

// Личные ответы (заказы покупателя, данные админки) не должны попадать в кэш CDN и браузера
const NO_STORE = [{ key: 'Cache-Control', value: 'no-store' }];

/** @type {Array<{ source: string; headers: Array<{ key: string; value: string }> }>} */
const securityHeaders = [
  { source: '/:path*', headers: [...COMMON, { key: 'Content-Security-Policy', value: SHOP_FRAME_ANCESTORS }] },
  { source: '/admin', headers: ADMIN_FRAME },
  { source: '/admin/:path*', headers: ADMIN_FRAME },
  { source: '/api/account/:path*', headers: NO_STORE },
  { source: '/api/admin/:path*', headers: [...NO_STORE, ...ADMIN_FRAME] },
];

module.exports = { securityHeaders, SHOP_FRAME_ANCESTORS };
