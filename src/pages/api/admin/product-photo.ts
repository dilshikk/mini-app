import type { NextApiRequest, NextApiResponse } from 'next';

import { getProduct } from '@/data/catalog';
import { adminContext } from '@/lib/api-user';
import { loadShopCatalog } from '@/lib/custom-catalog-store';
import { deleteProductPhoto, photosChatId, uploadProductPhoto } from '@/lib/product-photo-store';
import type { ProductPhoto } from '@/lib/product-photos';

type Data = { photo: ProductPhoto | null } | { error: string };

// Фото приходит base64 в JSON: до 2,5 МБ файла (MAX_PHOTO_BYTES) — около 3,4 МБ тела
export const config = { api: { bodyParser: { sizeLimit: '4mb' } } };

const UPLOAD_ERRORS = {
  'not-found': [404, 'Product not found'],
  'invalid-photo': [400, 'Invalid photo'],
  'not-configured': [503, 'Photos are not configured'],
  'upload-failed': [502, 'Failed to upload photo'],
} as const;

/**
 * Только администраторы (ADMIN_IDS), как остальные /api/admin/*.
 * POST   { initData, productId, photo: data:image/(jpeg|png|webp);base64,… } → { photo } — загрузить или заменить.
 * DELETE { initData, productId } → { photo: null } — удалить, магазин снова покажет иллюстрацию.
 * Файл хранит Telegram (служебный чат PRODUCT_PHOTOS_CHAT_ID), в базе — только file_id.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  const ctx = await adminContext(req, res, ['POST', 'DELETE']);
  if (!ctx) return;

  const productId = typeof ctx.body.productId === 'string' ? ctx.body.productId : '';
  try {
    // Свои товары из админки (#6) есть в каталоге только после загрузки из базы
    await loadShopCatalog(ctx.db);
  } catch (e) {
    console.error('Failed to load catalog', e);
    return res.status(503).json({ error: 'Failed to load catalog' });
  }
  if (!getProduct(productId)) return res.status(404).json({ error: 'Product not found' });

  try {
    if (req.method === 'DELETE') {
      await deleteProductPhoto(ctx.db, productId);
      return res.status(200).json({ photo: null });
    }

    const result = await uploadProductPhoto(
      ctx.db,
      { token: process.env.BOT_TOKEN, chatId: photosChatId() },
      ctx.user.id,
      productId,
      ctx.body.photo,
    );
    if (result.kind === 'ok') return res.status(200).json({ photo: result.photo });
    const [status, error] = UPLOAD_ERRORS[result.kind];
    return res.status(status).json({ error });
  } catch (e) {
    console.error('Failed to save product photo', e);
    return res.status(503).json({ error: 'Failed to save photo' });
  }
}
