import { categories } from '@/data/catalog';
import { adminProducts, loadOverrides } from '@/lib/admin-products';
import type { AdminCatalog, AdminCategory } from '@/lib/admin-types';
import type { ProductOverride } from '@/lib/catalog-overrides';
import {
  applyCustomCatalog,
  EMPTY_CUSTOM_CATALOG,
  newCustomId,
  parseCustomCatalog,
  type CategoryInput,
  type CustomCatalog,
  type CustomProduct,
  type ProductDetails,
} from '@/lib/custom-catalog';
import { isCustomCategorySlug } from '@/lib/custom-ids';
import { DbError, UNIQUE_VIOLATION, type Db } from '@/lib/db';
import { loadProductPhotos } from '@/lib/product-photo-store';
import { loadProductTexts } from '@/lib/product-text-store';
import { applyProductTexts, type ProductText } from '@/lib/product-texts';
import { num, optStr, str } from '@/lib/sql-values';

/** Только для сервера: свои товары и категории в custom_products / custom_categories (миграция 019). */

/** SQLSTATE: таблицы нет — миграция 019 ещё не применена */
const UNDEFINED_TABLE = '42P01';
const MAX_ID_ATTEMPTS = 5;

export const isMissingCatalogTables = (e: unknown) => e instanceof DbError && e.code === UNDEFINED_TABLE;

// Neon по HTTP отдаёт boolean текстом ('t' / 'f')
const bool = (v: unknown) => v === true || v === 't' || v === 'true';

/**
 * Свои категории и товары из базы, со скрытыми. Таблиц нет (не выполнен pnpm db:migrate) —
 * пустой список, чтобы магазин и заказы работали как раньше. Остальные ошибки пробрасываются.
 */
export async function loadCustomCatalog(db: Db): Promise<CustomCatalog> {
  try {
    const [cats, prods] = await Promise.all([
      db.query('SELECT slug, title_ru, title_uz, hidden FROM custom_categories ORDER BY created_at, slug'),
      db.query(
        `SELECT id, category, name_ru, name_uz, desc_ru, desc_uz, volume, pack_size, price, stock, hidden
FROM custom_products ORDER BY created_at, id`,
      ),
    ]);
    return parseCustomCatalog({
      categories: cats.map((r) => ({
        slug: str(r.slug),
        title: { ru: str(r.title_ru), uz: str(r.title_uz) },
        hidden: bool(r.hidden),
      })),
      products: prods.map((r) => ({
        id: str(r.id),
        category: str(r.category),
        name: { ru: str(r.name_ru), uz: str(r.name_uz) },
        desc: { ru: str(r.desc_ru), uz: str(r.desc_uz) },
        volume: optStr(r.volume),
        packSize: num(r.pack_size),
        price: num(r.price),
        stock: num(r.stock),
        hidden: bool(r.hidden),
      })),
    });
  } catch (e) {
    if (isMissingCatalogTables(e)) return EMPTY_CUSTOM_CATALOG;
    throw e;
  }
}

/** texts — название и описание товаров из кода, изменённые в админке (миграция 020) */
export type ShopCatalog = { custom: CustomCatalog; overrides: ProductOverride[]; texts: ProductText[] };

/**
 * Свои товары, правки цен и тексты товаров одним заходом. Каталог применяется целиком
 * (со скрытыми товарами): так getProduct находит их в API админки. Заказ после этого сам
 * применяет только видимые. Тексты применяются сразу: заказ сохраняет название на момент покупки.
 */
export async function loadShopCatalog(db: Db): Promise<ShopCatalog> {
  const [custom, overrides, texts] = await Promise.all([
    loadCustomCatalog(db),
    loadOverrides(db),
    // Без правок текстов магазин и заказы работают с текстами из кода: сбой здесь не должен ломать цены
    loadProductTexts(db).catch((e: unknown) => {
      console.error('Failed to load product texts', e);
      return [];
    }),
  ]);
  applyCustomCatalog(custom);
  applyProductTexts(texts);
  return { custom, overrides, texts };
}

/** Категории для админки: сначала из кода, затем свои (со скрытыми). */
export function adminCategories(custom: CustomCatalog): AdminCategory[] {
  const code = categories
    .filter((c) => !isCustomCategorySlug(c.slug))
    .map((c) => ({ slug: c.slug, title: { ...c.title }, custom: false, hidden: false }));
  const own = custom.categories.map((c) => ({ slug: c.slug, title: { ...c.title }, custom: true, hidden: c.hidden }));
  return [...code, ...own];
}

/**
 * Ответ API товаров админки: блюда с правками, текстами и фото,
 * категории и свои записи.
 */
export async function loadAdminCatalog(db: Db): Promise<AdminCatalog> {
  const [{ custom, overrides, texts }, photos] = await Promise.all([
    loadShopCatalog(db),
    // Без фото админка цен и остатков всё равно работает (например, миграция 015 ещё не применена)
    loadProductPhotos(db).catch((e: unknown) => {
      console.error('Failed to load product photos', e);
      return [];
    }),
  ]);
  // Пока шли запросы, заказ мог применить каталог без скрытых товаров — применяем полный ещё раз
  applyCustomCatalog(custom);
  applyProductTexts(texts);
  return {
    products: adminProducts(overrides, photos, custom, texts),
    categories: adminCategories(custom),
    custom,
  };
}

/** Вставка с новым случайным id; совпадение id (маловероятно) — пробуем другой. */
async function insertWithNewId(makeId: () => string, insert: (id: string) => Promise<unknown>): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const id = makeId();
    try {
      await insert(id);
      return id;
    } catch (e) {
      if (e instanceof DbError && e.code === UNIQUE_VIOLATION && attempt < MAX_ID_ATTEMPTS) continue;
      throw e;
    }
  }
}

export function insertCustomCategory(
  db: Db,
  c: CategoryInput,
  updatedBy: number,
  makeId: () => string = () => newCustomId('cat'),
): Promise<string> {
  return insertWithNewId(makeId, (slug) =>
    db.query(
      `INSERT INTO custom_categories (slug, title_ru, title_uz, hidden, created_by, updated_by)
VALUES ($1::text, $2::text, $3::text, $4::boolean, $5::bigint, $5::bigint)`,
      [slug, c.title.ru, c.title.uz, c.hidden, updatedBy],
    ),
  );
}

/** false — такой категории нет. */
export async function updateCustomCategory(db: Db, slug: string, c: CategoryInput, updatedBy: number): Promise<boolean> {
  const rows = await db.query(
    `UPDATE custom_categories SET title_ru = $2::text, title_uz = $3::text, hidden = $4::boolean,
  updated_by = $5::bigint, updated_at = now()
WHERE slug = $1::text RETURNING slug`,
    [slug, c.title.ru, c.title.uz, c.hidden, updatedBy],
  );
  return rows.length > 0;
}

export function insertCustomProduct(
  db: Db,
  p: Omit<CustomProduct, 'id'>,
  updatedBy: number,
  makeId: () => string = () => newCustomId('c'),
): Promise<string> {
  return insertWithNewId(makeId, (id) =>
    db.query(
      `INSERT INTO custom_products (id, category, name_ru, name_uz, desc_ru, desc_uz, volume, pack_size, price, stock,
  hidden, created_by, updated_by)
VALUES ($1::text, $2::text, $3::text, $4::text, $5::text, $6::text, $7::text, $8::int, $9::bigint, $10::int,
  $11::boolean, $12::bigint, $12::bigint)`,
      [id, p.category, p.name.ru, p.name.uz, p.desc.ru, p.desc.uz, p.volume, p.packSize, p.price, p.stock, p.hidden, updatedBy],
    ),
  );
}

/** Цена и остаток не меняются здесь — для них есть правки (product_overrides). false — товара нет. */
export async function updateCustomProduct(db: Db, id: string, p: ProductDetails, updatedBy: number): Promise<boolean> {
  const rows = await db.query(
    `UPDATE custom_products SET category = $2::text, name_ru = $3::text, name_uz = $4::text, desc_ru = $5::text,
  desc_uz = $6::text, volume = $7::text, pack_size = $8::int, hidden = $9::boolean, updated_by = $10::bigint,
  updated_at = now()
WHERE id = $1::text RETURNING id`,
    [id, p.category, p.name.ru, p.name.uz, p.desc.ru, p.desc.uz, p.volume, p.packSize, p.hidden, updatedBy],
  );
  return rows.length > 0;
}
