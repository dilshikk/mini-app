const { securityHeaders } = require('./security-headers');

// Меню открывается на сайте по адресу mado.uz/qr/menu: nginx сайта передаёт этот путь сюда.
// Для отдельного домена (menu.mado.uz) задайте BASE_PATH= (пусто).
const basePath = process.env.BASE_PATH ?? '/qr/menu';

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  basePath,
  // Страницам нужен тот же префикс для запроса /api/menu
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  async headers() {
    return securityHeaders;
  },
};
