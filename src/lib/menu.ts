import { LANGS, type L10n } from './i18n';

/**
 * Меню из API сайта mado.uz (/api/sections, /api/categories, /api/dishes).
 * Без браузера и сети: функции проверяются тестом (tests/menu.test.ts).
 */

export type MenuSection = { id: number; slug: string; title: L10n };
export type MenuCategory = { id: number; sectionId: number | null; title: L10n; image: string | null };
export type MenuDish = {
  id: number;
  categoryId: number;
  name: L10n;
  desc: L10n;
  /** Цена, сум */
  price: number;
  image: string | null;
  isNew: boolean;
  isSignature: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
};
export type Menu = { sections: MenuSection[]; categories: MenuCategory[]; dishes: MenuDish[] };
export type CategoryGroup = { section: MenuSection | null; categories: MenuCategory[] };

export const DEFAULT_SITE_URL = 'https://mado.uz';

// Так админка сайта прячет фото категории, не удаляя его (как на mado.uz/menu)
const HIDDEN_PREFIX = '__hidden__';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0']);

type Raw = Record<string, unknown>;

const isRecord = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const rows = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isRecord) : []);
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

function num(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

/** name_ru / name_uz / name_en / name_tr → текст на 4 языках. Пустой перевод — текст на русском. */
export function localized(row: Raw, prefix: string, fallback = ''): L10n {
  const values = LANGS.map((l) => str(row[`${prefix}_${l}`]));
  const primary = values[0] || str(row[prefix]) || values.find(Boolean) || fallback;
  return { ru: values[0] || primary, uz: values[1] || primary, en: values[2] || primary, tr: values[3] || primary };
}

/**
 * Адрес фото с сайта: «/uploads/x.jpg» → «https://mado.uz/uploads/x.jpg».
 * Адреса localhost (сервер сайта иногда отдаёт их) ведут на сайт, http → https
 * (Telegram не показывает http-картинки на https-странице). Скрытое фото — null.
 */
export function absoluteUrl(url: unknown, siteUrl = DEFAULT_SITE_URL): string | null {
  const raw = str(url);
  if (!raw || raw.startsWith(HIDDEN_PREFIX)) return null;
  const base = siteUrl.replace(/\/+$/, '');
  if (raw.startsWith('//')) return `https:${raw}`;
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      if (LOCAL_HOSTS.has(u.hostname)) return `${base}${u.pathname}${u.search}`;
      u.protocol = 'https:';
      return u.toString();
    } catch {
      return null;
    }
  }
  return `${base}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

export type RawMenu = { sections: unknown; categories: unknown; dishes: unknown };

/**
 * Ответы API сайта → меню мини-приложения. Только опубликованные блюда; категории без блюд
 * и разделы без категорий не показываются. Порядок — как в админке сайта.
 */
export function normalizeMenu(raw: RawMenu, siteUrl = DEFAULT_SITE_URL): Menu {
  const dishes: MenuDish[] = [];
  for (const row of rows(raw.dishes)) {
    const id = num(row.id);
    const categoryId = num(row.category_id);
    if (id === null || categoryId === null || str(row.status) !== 'published') continue;
    const name = localized(row, 'name');
    if (!name.ru) continue;
    dishes.push({
      id,
      categoryId,
      name,
      desc: localized(row, 'description'),
      price: Math.max(0, Math.round(num(row.price) ?? 0)),
      image: absoluteUrl(row.image_url, siteUrl),
      isNew: row.is_new === true,
      isSignature: row.is_signature === true,
      isVegetarian: row.is_vegetarian === true,
      isSpicy: row.is_spicy === true,
    });
  }

  const withDishes = new Set(dishes.map((dish) => dish.categoryId));
  const categories: MenuCategory[] = [];
  for (const row of rows(raw.categories)) {
    const id = num(row.id);
    if (id === null || !withDishes.has(id)) continue;
    categories.push({
      id,
      sectionId: num(row.section_id),
      title: localized(row, 'label', '—'),
      image: absoluteUrl(row.image_url, siteUrl),
    });
  }

  const categoryIds = new Set(categories.map((c) => c.id));
  const usedSections = new Set(categories.map((c) => c.sectionId));
  const sections: MenuSection[] = [];
  for (const row of rows(raw.sections)) {
    const id = num(row.id);
    if (id === null || !usedSections.has(id)) continue;
    const slug = str(row.slug);
    sections.push({ id, slug, title: localized(row, 'label', slug) });
  }

  return { sections, categories, dishes: dishes.filter((dish) => categoryIds.has(dish.categoryId)) };
}

/** Проверка ответа /api/menu в браузере. */
export function isMenu(v: unknown): v is Menu {
  return isRecord(v) && Array.isArray(v.sections) && Array.isArray(v.categories) && Array.isArray(v.dishes);
}

/** Категории по разделам сайта (Еда, Напитки, ...). Без раздела — в конце. */
export function groupCategories(menu: Menu): CategoryGroup[] {
  const groups: CategoryGroup[] = menu.sections
    .map((section) => ({ section, categories: menu.categories.filter((c) => c.sectionId === section.id) }))
    .filter((g) => g.categories.length > 0);
  const known = new Set(menu.sections.map((s) => s.id));
  const rest = menu.categories.filter((c) => c.sectionId === null || !known.has(c.sectionId));
  if (rest.length > 0) groups.push({ section: null, categories: rest });
  return groups;
}

/** Ключ раздела в адресе: /catalog?section=food. Категории без раздела — «other». */
export const OTHER_GROUP = 'other';

export function groupKey(group: CategoryGroup): string {
  if (!group.section) return OTHER_GROUP;
  return group.section.slug || String(group.section.id);
}

export const findGroup = (menu: Menu, key: string): CategoryGroup | undefined =>
  groupCategories(menu).find((g) => groupKey(g) === key);

export const groupOfCategory = (menu: Menu, categoryId: number): CategoryGroup | undefined =>
  groupCategories(menu).find((g) => g.categories.some((c) => c.id === categoryId));

/** Все категории в порядке разделов. */
export const orderedCategories = (menu: Menu): MenuCategory[] => groupCategories(menu).flatMap((g) => g.categories);

export const dishesIn = (menu: Menu, categoryId: number): MenuDish[] =>
  menu.dishes.filter((dish) => dish.categoryId === categoryId);

export const findDish = (menu: Menu, id: number) => menu.dishes.find((dish) => dish.id === id);
export const findCategory = (menu: Menu, id: number) => menu.categories.find((c) => c.id === id);

/** Фото категории, а если его нет — фото первого блюда с фото. */
export function categoryCover(menu: Menu, category: MenuCategory): string | null {
  return category.image ?? menu.dishes.find((dish) => dish.categoryId === category.id && dish.image)?.image ?? null;
}

/** Фото раздела для карточки на главной: первое найденное фото его категорий. */
export function groupCover(menu: Menu, group: CategoryGroup): string | null {
  for (const category of group.categories) {
    const cover = categoryCover(menu, category);
    if (cover) return cover;
  }
  return null;
}

/**
 * «Популярное» на главной: фирменные, затем новинки, затем по одному блюду из каждой категории
 * (чтобы без отметок в админке подборка была разнообразной), затем остальные. Без повторов.
 */
export function popularDishes(menu: Menu, limit: number): MenuDish[] {
  const flagged = menu.dishes
    .filter((dish) => dish.isSignature || dish.isNew)
    .sort((a, b) => Number(b.isSignature) - Number(a.isSignature));
  const firstOfCategory = orderedCategories(menu)
    .map((c) => menu.dishes.find((dish) => dish.categoryId === c.id))
    .filter((dish): dish is MenuDish => dish !== undefined);

  const seen = new Set<number>();
  const result: MenuDish[] = [];
  for (const dish of [...flagged, ...firstOfCategory, ...menu.dishes]) {
    if (result.length >= limit) break;
    if (seen.has(dish.id)) continue;
    seen.add(dish.id);
    result.push(dish);
  }
  return result;
}

/** Генератор псевдослучайных чисел 0..1 из seed (mulberry32): одинаковый seed — одинаковый порядок. */
function seededRandom(seed: number): () => number {
  let a = Math.floor(seed * 2 ** 32) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * «Вам может понравиться» в карточке блюда: случайные блюда того же раздела (Еда, Напитки, ...),
 * а если их мало — случайные из остального меню. Само блюдо не попадает, повторов нет.
 * seed (0..1) задаёт порядок: новый seed при каждом открытии — каждый раз другая подборка.
 */
export function relatedDishes(menu: Menu, dish: MenuDish, limit: number, seed: number): MenuDish[] {
  const random = seededRandom(seed);
  const group = groupOfCategory(menu, dish.categoryId);
  const groupIds = new Set(group?.categories.map((c) => c.id) ?? []);
  const others = menu.dishes.filter((d) => d.id !== dish.id);
  const sameGroup = others.filter((d) => groupIds.has(d.categoryId));
  const rest = others.filter((d) => !groupIds.has(d.categoryId));
  return [...shuffled(sameGroup, random), ...shuffled(rest, random)].slice(0, limit);
}

/** Поиск по названию и описанию на всех языках: гость может искать «plov» в русском меню. */
export function searchDishes(menu: Menu, q: string): MenuDish[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return menu.dishes.filter((dish) =>
    LANGS.some((l) => dish.name[l].toLowerCase().includes(s) || dish.desc[l].toLowerCase().includes(s)),
  );
}

/** id из адреса (/product/12). Всё, кроме целого числа, — null. */
export function parseId(v: unknown): number | null {
  return typeof v === 'string' && /^\d{1,9}$/.test(v) ? Number(v) : null;
}
