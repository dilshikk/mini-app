/** Фото товаров на сервере: загрузка в Telegram, file_id в базе. Только для API: нужен BOT_TOKEN. */

import { getProduct } from '@/data/catalog';
import { escapeHtml, sendPhoto, type Fetch } from '@/lib/bot';
import type { Db } from '@/lib/db';
import { parseProductPhotos, type ProductPhoto } from '@/lib/product-photos';
import { num, optStr, str } from '@/lib/sql-values';
import { parsePhotoDataUrl } from '@/lib/support-photo';

// Версия фото — время загрузки в мс: целое, растёт при каждой замене
const VERSION = '(extract(epoch FROM updated_at) * 1000)::bigint AS version';

/** Все загруженные фото (строки с неизвестными товарами пропускаются). */
export async function loadProductPhotos(db: Db): Promise<ProductPhoto[]> {
  const rows = await db.query(`SELECT product_id, ${VERSION} FROM product_photos`);
  return parseProductPhotos(rows.map((r) => ({ productId: str(r.product_id), version: num(r.version) })));
}

/** file_id фото товара; null — фото не загружено. */
export async function getProductPhotoFileId(db: Db, productId: string): Promise<string | null> {
  const [row] = await db.query('SELECT file_id FROM product_photos WHERE product_id = $1::text', [productId]);
  return optStr(row?.file_id);
}

/** Удаляет фото: магазин снова показывает иллюстрацию. false — фото и не было. */
export async function deleteProductPhoto(db: Db, productId: string): Promise<boolean> {
  const rows = await db.query('DELETE FROM product_photos WHERE product_id = $1::text RETURNING product_id', [productId]);
  return rows.length > 0;
}

type Env = Record<string, string | undefined>;

/** Куда складывать фото товаров: PRODUCT_PHOTOS_CHAT_ID, иначе чат менеджеров. null — некуда. */
export const photosChatId = (env: Env = process.env): string | null =>
  env.PRODUCT_PHOTOS_CHAT_ID?.trim() || env.ADMIN_CHAT_ID?.trim() || null;

/** Подпись в служебном чате: по ней видно, какой товар и кто загрузил. */
export function productPhotoCaption(productId: string, adminId: number): string {
  const name = getProduct(productId)?.name.ru ?? productId;
  return ['<b>Фото товара</b>', escapeHtml(name), `id: ${escapeHtml(productId)}`, `Загрузил: ${adminId}`].join('\n');
}

export type PhotoConfig = { token: string | undefined; chatId: string | null; fetchImpl?: Fetch };

export type UploadResult =
  | { kind: 'ok'; photo: ProductPhoto }
  | { kind: 'not-found' }
  | { kind: 'invalid-photo' }
  | { kind: 'not-configured' }
  | { kind: 'upload-failed' };

/**
 * Загрузка фото товара: проверка товара и файла → sendPhoto в служебный чат → file_id в базу.
 * Повторная загрузка заменяет фото. В базу ничего не пишется, если Telegram не принял файл.
 */
export async function uploadProductPhoto(
  db: Db,
  config: PhotoConfig,
  adminId: number,
  productId: string,
  rawPhoto: unknown,
): Promise<UploadResult> {
  if (!getProduct(productId)) return { kind: 'not-found' };
  const photo = parsePhotoDataUrl(rawPhoto);
  if (!photo) return { kind: 'invalid-photo' };
  if (!config.token || !config.chatId) return { kind: 'not-configured' };

  const fileId = await sendPhoto(config.token, config.chatId, photo, productPhotoCaption(productId, adminId), config.fetchImpl);
  if (!fileId) return { kind: 'upload-failed' };

  const [row] = await db.query(
    `INSERT INTO product_photos (product_id, file_id, updated_by)
VALUES ($1::text, $2::text, $3::bigint)
ON CONFLICT (product_id) DO UPDATE SET
  file_id = EXCLUDED.file_id, updated_by = EXCLUDED.updated_by, updated_at = now()
RETURNING ${VERSION}`,
    [productId, fileId, adminId],
  );
  return { kind: 'ok', photo: { productId, version: num(row?.version) } };
}
