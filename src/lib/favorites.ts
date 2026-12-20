import { findDish, type Menu, type MenuDish } from './menu';

/**
 * Избранное гостя: id блюд, новые в начале. Хранится в cookie на 365 дней и дублируется
 * в localStorage (в Telegram Web cookie во фрейме могут блокироваться).
 * Без браузера: функции проверяются тестом (tests/favorites.test.ts).
 */

export const FAVORITES_KEY = 'mado-fav';
export const FAVORITES_MAX_AGE = 365 * 24 * 60 * 60;
// Ограничение держит cookie далеко от лимита 4 КБ
export const FAVORITES_LIMIT = 200;

/** «12.5.40» → [12, 5, 40]. Мусор и повторы отбрасываются. */
export function parseFavorites(raw: string | null | undefined): number[] {
  if (!raw) return [];
  const seen = new Set<number>();
  const ids: number[] = [];
  for (const part of raw.split(/[.,]/)) {
    const s = part.trim();
    if (!/^\d{1,9}$/.test(s)) continue;
    const id = Number(s);
    if (seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids.slice(0, FAVORITES_LIMIT);
}

// Точка вместо запятой: запятая в значении cookie не по стандарту
export const serializeFavorites = (ids: number[]): string => ids.join('.');

/** Добавить (в начало) или убрать блюдо. */
export function toggleFavorite(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids].slice(0, FAVORITES_LIMIT);
}

/** Значение cookie по имени из document.cookie. */
export function readCookie(cookie: string, name: string): string | null {
  for (const part of cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

/** Блюда из избранного в порядке добавления. Снятые с публикации пропускаются. */
export function favoriteDishes(menu: Menu, ids: number[]): MenuDish[] {
  return ids.map((id) => findDish(menu, id)).filter((dish): dish is MenuDish => dish !== undefined);
}
