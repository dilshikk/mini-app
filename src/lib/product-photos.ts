import { getProduct } from '@/data/catalog';
import { isCustomProductId } from '@/lib/custom-ids';

/**
 * Фото товаров из админки: что знает магазин. Модуль без серверных зависимостей —
 * им пользуются и API, и браузер (как catalog-overrides).
 */
export type ProductPhoto = {
  productId: string;
  /** Время последней загрузки, мс. Входит в адрес фото, чтобы кэш не показывал старое */
  version: number;
};

/**
 * Проверяет одну запись из JSON (ответ /api/catalog). null — неизвестный товар или неверная версия.
 * Свой товар из админки (#6) узнаётся по формату id: разбор не зависит от порядка загрузки каталога.
 */
export function parseProductPhoto(raw: unknown): ProductPhoto | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.productId !== 'string' || (!getProduct(r.productId) && !isCustomProductId(r.productId))) return null;
  if (typeof r.version !== 'number' || !Number.isSafeInteger(r.version) || r.version < 0) return null;
  return { productId: r.productId, version: r.version };
}

/** Список фото: некорректные записи и неизвестные товары пропускаются. */
export function parseProductPhotos(raw: unknown): ProductPhoto[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(parseProductPhoto).filter((p): p is ProductPhoto => p !== null);
}

/** Публичный адрес фото. ?v= меняется при замене фото — CDN и браузер берут новое. */
export const productPhotoUrl = ({ productId, version }: ProductPhoto) =>
  `/api/product-photo/${encodeURIComponent(productId)}?v=${version}`;

// Фото, которые видит магазин. Заполняется из /api/catalog до показа страниц (как applyOverrides)
let shopPhotos = new Map<string, ProductPhoto>();

/** Запоминает список фото из /api/catalog. Новый список полностью заменяет старый: удалённое фото пропадает. */
export function applyProductPhotos(list: readonly ProductPhoto[]): void {
  shopPhotos = new Map(list.map((p) => [p.productId, p]));
}

/** Фото товара в магазине; null — фото не загружали. */
export const shopPhotoOf = (productId: string): ProductPhoto | null => shopPhotos.get(productId) ?? null;

/**
 * Адреса картинок в порядке попытки: фото из админки → поле image из catalog.ts.
 * Пустой список — показывать иллюстрацию-заглушку.
 */
export function productImageSources(photo: ProductPhoto | null, image?: string): string[] {
  const list: string[] = [];
  if (photo) list.push(productPhotoUrl(photo));
  if (image) list.push(image);
  return list;
}
