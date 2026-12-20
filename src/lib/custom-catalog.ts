import { categories, products, type ArtKind } from '@/data/catalog';
import { replaceCustomBases, validateOverride } from '@/lib/catalog-overrides';
import { isCustomCategorySlug, isCustomProductId } from '@/lib/custom-ids';
import type { L10n } from '@/lib/i18n';

export { isCustomCategorySlug, isCustomProductId, newCustomId } from '@/lib/custom-ids';

/**
 * Свои товары и категории из админки (задача #6). Модуль без серверных зависимостей:
 * им пользуются и API, и браузер (как catalog-overrides). Проверки те же, что CHECK в миграции 019.
 */
export const LIMITS = { title: 60, name: 120, desc: 1000, volume: 20, packSize: 100_000 } as const;

export type CategoryInput = { title: L10n; hidden: boolean };
export type CustomCategory = CategoryInput & { slug: string };

/** Что менеджер может менять у своего товара. Цена и остаток — обычными правками */
export type ProductDetails = {
  category: string;
  name: L10n;
  desc: L10n;
  volume: string | null;
  packSize: number;
  hidden: boolean;
};
/** price и stock — значения при создании («как в каталоге» для этого товара) */
export type CustomProduct = ProductDetails & { id: string; price: number; stock: number };
export type CustomCatalog = { categories: CustomCategory[]; products: CustomProduct[] };

export const EMPTY_CUSTOM_CATALOG: CustomCatalog = { categories: [], products: [] };

export type CatalogError = 'title' | 'name' | 'desc' | 'volume' | 'pack_size' | 'category' | 'price' | 'stock';
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: CatalogError };

const fail = (error: CatalogError): { ok: false; error: CatalogError } => ({ ok: false, error });

const asRecord = (raw: unknown): Record<string, unknown> | null =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;

/** Строка без лишних пробелов; '' — пусто; null — не строка или слишком длинная. */
function cleanText(v: unknown, max: number, multiline: boolean): string | null {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') return null;
  const s = multiline ? v.trim() : v.trim().replace(/\s+/g, ' ');
  return s.length <= max ? s : null;
}

/** Текст на двух языках: заполнен один — второй берёт тот же текст (как адрес самовывоза). */
export function parseL10n(raw: unknown, max: number, opts: { required: boolean; multiline?: boolean }): L10n | null {
  if (raw === undefined || raw === null) return opts.required ? null : { ru: '', uz: '' };
  const r = asRecord(raw);
  if (!r) return null;
  const ru = cleanText(r.ru, max, opts.multiline ?? false);
  const uz = cleanText(r.uz, max, opts.multiline ?? false);
  if (ru === null || uz === null) return null;
  if (opts.required && !ru && !uz) return null;
  return { ru: ru || uz, uz: uz || ru };
}

export function parseCategoryInput(raw: unknown): Parsed<CategoryInput> {
  const r = asRecord(raw);
  const title = r ? parseL10n(r.title, LIMITS.title, { required: true }) : null;
  if (!r || !title) return fail('title');
  return { ok: true, value: { title, hidden: r.hidden === true } };
}

/** Название, описание, категория, объём, фасовка и видимость. knownCategory — есть ли такая категория. */
export function parseProductDetails(raw: unknown, knownCategory: (slug: string) => boolean): Parsed<ProductDetails> {
  const r = asRecord(raw);
  const category = r?.category;
  if (!r || typeof category !== 'string' || !knownCategory(category)) return fail('category');
  const name = parseL10n(r.name, LIMITS.name, { required: true });
  if (!name) return fail('name');
  const desc = parseL10n(r.desc, LIMITS.desc, { required: false, multiline: true });
  if (!desc) return fail('desc');
  const volume = cleanText(r.volume, LIMITS.volume, false);
  if (volume === null) return fail('volume');
  const packSize = r.packSize;
  if (typeof packSize !== 'number' || !Number.isInteger(packSize) || packSize < 1 || packSize > LIMITS.packSize) {
    return fail('pack_size');
  }
  return { ok: true, value: { category, name, desc, volume: volume || null, packSize, hidden: r.hidden === true } };
}

/** Цена и остаток при создании: те же правила, что у правки (validateOverride). */
export function parseStartValues(raw: unknown): Parsed<{ price: number; stock: number }> {
  const r = asRecord(raw);
  const price = r?.price;
  const stock = r?.stock;
  if (typeof price !== 'number') return fail('price');
  if (typeof stock !== 'number') return fail('stock');
  const error = validateOverride({ price, oldPrice: null, stock });
  if (error === 'price' || error === 'old_price') return fail('price');
  if (error === 'stock') return fail('stock');
  return { ok: true, value: { price, stock } };
}

/** Категория из src/data/catalog.ts (не из админки). */
const isCodeCategory = (slug: string) => !isCustomCategorySlug(slug) && categories.some((c) => c.slug === slug);

/**
 * Каталог из JSON (ответ /api/catalog или строки базы). Записи с неверным id, неизвестной
 * категорией или неверными полями пропускаются, повторы — тоже.
 */
export function parseCustomCatalog(raw: unknown): CustomCatalog {
  const r = asRecord(raw);
  if (!r) return { categories: [], products: [] };

  const cats: CustomCategory[] = [];
  for (const item of Array.isArray(r.categories) ? r.categories : []) {
    const c = asRecord(item);
    const slug = c?.slug;
    if (!c || !isCustomCategorySlug(slug) || cats.some((x) => x.slug === slug)) continue;
    const parsed = parseCategoryInput(c);
    if (parsed.ok) cats.push({ slug, ...parsed.value });
  }

  const known = (slug: string) => isCodeCategory(slug) || cats.some((c) => c.slug === slug);
  const prods: CustomProduct[] = [];
  for (const item of Array.isArray(r.products) ? r.products : []) {
    const p = asRecord(item);
    const id = p?.id;
    if (!p || !isCustomProductId(id) || prods.some((x) => x.id === id)) continue;
    const details = parseProductDetails(p, known);
    const start = parseStartValues(p);
    if (details.ok && start.ok) prods.push({ id, ...details.value, ...start.value });
  }
  return { categories: cats, products: prods };
}

/** То, что видят покупатели: без скрытых товаров и без товаров скрытых категорий. */
export function visibleCatalog(c: CustomCatalog): CustomCatalog {
  const hiddenCats = new Set(c.categories.filter((x) => x.hidden).map((x) => x.slug));
  return {
    categories: c.categories.filter((x) => !x.hidden),
    products: c.products.filter((p) => !p.hidden && !hiddenCats.has(p.category)),
  };
}

// Вид своих категорий и товаров в магазине: иллюстрация-заглушка, пока нет фото
const CUSTOM_CATEGORY_LOOK: { from: string; to: string; art: ArtKind } = { from: '#d8c3a0', to: '#7d6440', art: 'container' };
const CUSTOM_TONE = '#e0cfb4';

function removeWhere<T>(list: T[], test: (item: T) => boolean): void {
  for (let i = list.length - 1; i >= 0; i--) if (test(list[i])) list.splice(i, 1);
}

/**
 * Кладёт свои категории и товары в общий каталог (src/data/catalog.ts) и регистрирует их
 * значения «как в каталоге», поэтому правки цен, остатки и списание работают как у товаров
 * из кода. Новый список полностью заменяет прежний. Массивы меняются на месте: модули и
 * страницы импортируют именно эти ссылки. После вызова нужно заново применить applyOverrides.
 */
export function applyCustomCatalog(c: CustomCatalog): void {
  removeWhere(categories, (x) => isCustomCategorySlug(x.slug));
  removeWhere(products, (p) => isCustomProductId(p.id));
  for (const cat of c.categories) {
    categories.push({ slug: cat.slug, title: { ...cat.title }, ...CUSTOM_CATEGORY_LOOK });
  }
  for (const p of c.products) {
    const art = categories.find((x) => x.slug === p.category)?.art ?? CUSTOM_CATEGORY_LOOK.art;
    products.push({
      id: p.id,
      category: p.category,
      name: { ...p.name },
      desc: { ...p.desc },
      ...(p.volume ? { volume: p.volume } : {}),
      price: p.price,
      packSize: p.packSize,
      stock: p.stock,
      art,
      tone: CUSTOM_TONE,
    });
  }
  replaceCustomBases(c.products.map((p) => [p.id, { price: p.price, oldPrice: null, stock: p.stock }] as const));
}
