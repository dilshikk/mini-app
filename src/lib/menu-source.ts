import { DEFAULT_SITE_URL, normalizeMenu, type Menu } from './menu';

/**
 * Только для сервера (/api/menu). Меню берётся с сайта mado.uz и хранится в памяти минуту:
 * меню открывается быстрее, а сайт не получает запрос на каждое открытие.
 * Правки в mado.uz/admin видны в мини-приложении примерно через минуту.
 */

const TTL_MS = 60_000;
const TIMEOUT_MS = 8_000;

let cache: { menu: Menu; at: number } | null = null;
let pending: Promise<Menu> | null = null;

const trim = (url: string) => url.replace(/\/+$/, '');
export const siteUrl = () => trim(process.env.MADO_SITE_URL || DEFAULT_SITE_URL);
const apiUrl = () => trim(process.env.MADO_API_URL || `${siteUrl()}/api`);

async function getJson(path: string, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(`${apiUrl()}${path}`, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

async function load(): Promise<Menu> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const [sections, categories, dishes] = await Promise.all([
      getJson('/sections', controller.signal),
      getJson('/categories', controller.signal),
      getJson('/dishes?status=published', controller.signal),
    ]);
    const menu = normalizeMenu({ sections, categories, dishes }, siteUrl());
    cache = { menu, at: Date.now() };
    return menu;
  } finally {
    clearTimeout(timer);
  }
}

/** Меню из кэша или с сайта. Если сайт недоступен, отдаём последнее загруженное меню (stale). */
export async function getMenu(): Promise<{ menu: Menu; stale: boolean }> {
  if (cache && Date.now() - cache.at < TTL_MS) return { menu: cache.menu, stale: false };
  // Одновременные запросы ждут одну загрузку, а не идут на сайт каждый
  pending ??= load().finally(() => {
    pending = null;
  });
  try {
    return { menu: await pending, stale: false };
  } catch (e) {
    if (!cache) throw e;
    console.error('mado.uz is unavailable, serving the last loaded menu', e);
    return { menu: cache.menu, stale: true };
  }
}
