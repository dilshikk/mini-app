import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import config from '../security-headers.js';

type Rule = { source: string; headers: Array<{ key: string; value: string }> };
const { securityHeaders, SHOP_FRAME_ANCESTORS } = config as unknown as {
  securityHeaders: Rule[];
  SHOP_FRAME_ANCESTORS: string;
};

// Упрощённое сопоставление адреса с правилом Next.js: `/:path*` — любой хвост
function matches(source: string, path: string): boolean {
  if (source.endsWith('/:path*')) {
    const prefix = source.slice(0, -'/:path*'.length);
    return prefix === '' || path === prefix || path.startsWith(`${prefix}/`);
  }
  return source === path;
}

// Как Next.js: правила по порядку, одинаковый заголовок — побеждает последнее
function headersFor(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rule of securityHeaders) {
    if (!matches(rule.source, path)) continue;
    for (const h of rule.headers) out[h.key] = h.value;
  }
  return out;
}

describe('заголовки безопасности (#110)', () => {
  it('админку нельзя встроить в чужую страницу', () => {
    for (const path of ['/admin', '/admin/products', '/admin/stats']) {
      const h = headersFor(path);
      assert.equal(h['X-Frame-Options'], 'DENY', path);
      assert.equal(h['Content-Security-Policy'], "frame-ancestors 'none'", path);
    }
  });

  it('магазин открывается во фрейме Telegram Web', () => {
    assert.ok(SHOP_FRAME_ANCESTORS.includes('https://web.telegram.org'));
    for (const path of ['/', '/product/abc', '/profile/orders/A1']) {
      const h = headersFor(path);
      assert.equal(h['X-Frame-Options'], undefined, path);
      assert.equal(h['Content-Security-Policy'], SHOP_FRAME_ANCESTORS, path);
    }
  });

  it('общие заголовки на всех страницах', () => {
    for (const path of ['/', '/admin', '/api/catalog']) {
      const h = headersFor(path);
      assert.equal(h['X-Content-Type-Options'], 'nosniff', path);
      assert.equal(h['Referrer-Policy'], 'strict-origin-when-cross-origin', path);
      assert.ok(h['Permissions-Policy']?.includes('geolocation=(self)'), path);
      assert.ok(h['Permissions-Policy']?.includes('camera=()'), path);
    }
  });

  it('личные API не кэшируются, публичные — не трогаем', () => {
    assert.equal(headersFor('/api/account/orders')['Cache-Control'], 'no-store');
    assert.equal(headersFor('/api/admin/stats')['Cache-Control'], 'no-store');
    // Каталог и фото кэшируются на CDN своими заголовками
    assert.equal(headersFor('/api/catalog')['Cache-Control'], undefined);
    assert.equal(headersFor('/api/product-photo/p1')['Cache-Control'], undefined);
  });

  it('строгие правила админки идут после общих (последнее правило побеждает)', () => {
    const general = securityHeaders.findIndex((r) => r.source === '/:path*');
    const admin = securityHeaders.findIndex((r) => r.source === '/admin/:path*');
    assert.ok(general >= 0 && admin > general);
  });
});
