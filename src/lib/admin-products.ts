import { products } from '@/data/catalog';
import type { AdminProduct } from '@/lib/admin-types';
import { baseOf, parseOverrides, type ProductOverride } from '@/lib/catalog-overrides';
import { EMPTY_CUSTOM_CATALOG, type CustomCatalog } from '@/lib/custom-catalog';
import type { Db } from '@/lib/db';
import type { ProductPhoto } from '@/lib/product-photos';
import { baseTextOf, type ProductText } from '@/lib/product-texts';
import { num, optNum, str } from '@/lib/sql-values';

/** Все правки товаров из базы (строки с неизвестными товарами пропускаются). */
export async function loadOverrides(db: Db): Promise<ProductOverride[]> {
  const rows = await db.query('SELECT product_id, price, old_price, stock FROM product_overrides');
  return parseOverrides(
    rows.map((r) => ({
      productId: str(r.product_id),
      price: num(r.price),
      oldPrice: optNum(r.old_price),
      stock: num(r.stock),
    })),
  );
}

export async function saveOverride(db: Db, o: ProductOverride, updatedBy: number): Promise<void> {
  await db.query(
    `INSERT INTO product_overrides (product_id, price, old_price, stock, updated_by)
VALUES ($1, $2::bigint, $3::bigint, $4::int, $5::bigint)
ON CONFLICT (product_id) DO UPDATE SET
  price = EXCLUDED.price, old_price = EXCLUDED.old_price, stock = EXCLUDED.stock,
  updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [o.productId, o.price, o.oldPrice, o.stock, updatedBy],
  );
}

export async function deleteOverride(db: Db, productId: string): Promise<void> {
  await db.query('DELETE FROM product_overrides WHERE product_id = $1', [productId]);
}

const strip = ({ price, oldPrice, stock }: ProductOverride) => ({ price, oldPrice, stock });

const stripText = ({ name, desc }: ProductText) => ({ name: { ...name }, desc: { ...desc } });

/**
 * Товары каталога для админки: значения из кода, правка и фото (если есть).
 * Свои товары из админки (#6) — с полем custom: по нему страница открывает форму названия и описания.
 * Товары из кода — с полем text: текст из кода и правка текста (миграция 020).
 */
export function adminProducts(
  overrides: readonly ProductOverride[],
  photos: readonly ProductPhoto[] = [],
  custom: CustomCatalog = EMPTY_CUSTOM_CATALOG,
  texts: readonly ProductText[] = [],
): AdminProduct[] {
  const byId = new Map(overrides.map((o) => [o.productId, o]));
  const photoById = new Map(photos.map((p) => [p.productId, p]));
  const customById = new Map(custom.products.map((p) => [p.id, p]));
  const textById = new Map(texts.map((t) => [t.productId, t]));
  return products.flatMap((p) => {
    const base = baseOf(p.id);
    if (!base) return [];
    const o = byId.get(p.id);
    const own = customById.get(p.id);
    const baseText = own ? undefined : baseTextOf(p.id);
    const text = textById.get(p.id);
    return [
      {
        id: p.id,
        category: p.category,
        name: p.name,
        packSize: p.packSize,
        base,
        override: o ? strip(o) : null,
        photo: photoById.get(p.id) ?? null,
        ...(own ? { custom: own } : {}),
        ...(baseText ? { text: { base: baseText, override: text ? stripText(text) : null } } : {}),
      },
    ];
  });
}
