/** Загрузка и удаление фото товара из админки (задача #53). Браузерная часть к /api/admin/product-photo. */

import { withInitData } from '@/lib/api-client';
import { parseProductPhoto, type ProductPhoto } from '@/lib/product-photos';

export type PhotoRequestFailure = 'invalid' | 'too-large' | 'not-configured' | 'forbidden' | 'network' | 'error';
export type PhotoRequestResult = { status: 'ok'; photo: ProductPhoto | null } | { status: PhotoRequestFailure };

/** Ответ сервера → понятная причина для тоста. Без сети — покрыто тестами. */
export function photoResultFromResponse(httpStatus: number, body: unknown): PhotoRequestResult {
  if (httpStatus >= 200 && httpStatus < 300) {
    if (isObj(body) && body.photo === null) return { status: 'ok', photo: null };
    const photo = isObj(body) ? parseProductPhoto(body.photo) : null;
    return photo ? { status: 'ok', photo } : { status: 'error' };
  }
  if (httpStatus === 400) return { status: 'invalid' };
  // 413 отдаёт сам Next, если тело больше лимита bodyParser
  if (httpStatus === 413) return { status: 'too-large' };
  if (httpStatus === 401 || httpStatus === 403) return { status: 'forbidden' };
  if (httpStatus === 503 && isObj(body) && body.error === 'Photos are not configured') return { status: 'not-configured' };
  return { status: 'error' };
}

/** В Telegram — с initData, в браузере — с cookie-сессией админки (#55). */
async function send(method: 'POST' | 'DELETE', body: Record<string, unknown>): Promise<PhotoRequestResult> {
  let res: Response;
  try {
    res = await fetch('/api/admin/product-photo', {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(withInitData(body)),
    });
  } catch {
    // fetch падает только без сети (или сервер недоступен)
    return { status: 'network' };
  }
  const data: unknown = await res.json().catch(() => null);
  return photoResultFromResponse(res.status, data);
}

/** photo — data:image/(webp|jpeg);base64,… после compressProductPhoto. */
export const requestPhotoUpload = (productId: string, photo: string) => send('POST', { productId, photo });

export const requestPhotoDelete = (productId: string) => send('DELETE', { productId });

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
