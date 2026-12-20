import { getProduct, products } from '@/data/catalog';
import { isCustomProductId } from '@/lib/custom-ids';

/**
 * Правки товара из админки: цена, старая цена и остаток поверх статического каталога.
 * Модуль без серверных зависимостей: им пользуются и API, и браузер.
 */
export type OverrideInput = { price: number; oldPrice: number | null; stock: number };
export type ProductOverride = OverrideInput & { productId: string };
export type OverrideError = 'price' | 'old_price' | 'stock';

export const MAX_PRICE = 1_000_000_000;
/** Остаток в штуках (как `stock` в каталоге) */
export const MAX_STOCK = 100_000_000;

/** Те же правила, что и CHECK в таблице product_overrides. */
export function validateOverride(o: OverrideInput): OverrideError | null {
  if (!Number.isInteger(o.price) || o.price <= 0 || o.price > MAX_PRICE) return 'price';
  if (o.oldPrice !== null && (!Number.isInteger(o.oldPrice) || o.oldPrice <= o.price || o.oldPrice > MAX_PRICE)) {
    return 'old_price';
  }
  if (!Number.isInteger(o.stock) || o.stock < 0 || o.stock > MAX_STOCK) return 'stock';
  return null;
}

/**
 * Проверяет одну правку из JSON (ответ API или тело запроса). Товар — из кода или свой
 * из админки (#6) по формату id: так разбор не зависит от того, загружен ли уже свой каталог.
 */
export function parseOverride(raw: unknown): ProductOverride | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.productId !== 'string' || (!getProduct(r.productId) && !isCustomProductId(r.productId))) return null;
  if (typeof r.price !== 'number' || typeof r.stock !== 'number') return null;
  const oldPrice = r.oldPrice === null || r.oldPrice === undefined ? null : r.oldPrice;
  if (oldPrice !== null && typeof oldPrice !== 'number') return null;
  const o: ProductOverride = { productId: r.productId, price: r.price, oldPrice, stock: r.stock };
  return validateOverride(o) ? null : o;
}

/** Список правок: некорректные записи и неизвестные товары пропускаются. */
export function parseOverrides(raw: unknown): ProductOverride[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(parseOverride).filter((o): o is ProductOverride => o !== null);
}

// Значения из кода до любых правок. Снимок делается при загрузке модуля
const BASE = new Map<string, OverrideInput>(
  products.map((p) => [p.id, { price: p.price, oldPrice: p.oldPrice ?? null, stock: p.stock }]),
);

export const baseOf = (productId: string): OverrideInput | undefined => BASE.get(productId);

// Свои товары из админки (#6), чьи базовые значения сейчас в BASE
let customBaseIds: string[] = [];

/**
 * Значения «как в каталоге» для своих товаров из админки (цена и остаток при создании).
 * Новый список заменяет прежний. Товары из кода так переопределить нельзя.
 */
export function replaceCustomBases(entries: ReadonlyArray<readonly [string, OverrideInput]>): void {
  for (const id of customBaseIds) BASE.delete(id);
  customBaseIds = [];
  for (const [id, base] of entries) {
    if (BASE.has(id)) continue;
    BASE.set(id, { price: base.price, oldPrice: base.oldPrice, stock: base.stock });
    customBaseIds.push(id);
  }
}

/**
 * Применяет правки к объектам каталога на месте. Сначала каждый товар возвращается
 * к значениям из кода, поэтому удалённая правка не оставляет старое значение.
 */
export function applyOverrides(list: readonly ProductOverride[]): void {
  const byId = new Map(list.map((o) => [o.productId, o]));
  for (const p of products) {
    const base = BASE.get(p.id);
    if (!base) continue;
    const o = byId.get(p.id) ?? base;
    p.price = o.price;
    p.stock = o.stock;
    p.oldPrice = o.oldPrice ?? undefined;
  }
}
