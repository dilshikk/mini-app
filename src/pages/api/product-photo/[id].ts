import type { NextApiRequest, NextApiResponse } from 'next';

import { getProduct } from '@/data/catalog';
import { downloadPhoto } from '@/lib/bot';
import { isCustomProductId } from '@/lib/custom-ids';
import { getDb } from '@/lib/db';
import { getProductPhotoFileId } from '@/lib/product-photo-store';

/**
 * GET /api/product-photo/<productId>?v=<версия> → фото товара (байты картинки), публично.
 * Файл скачивается с серверов Telegram через getFile; токен бота не попадает ни в ответ, ни в адрес.
 * 404 — товара нет или фото не загружено (магазин покажет иллюстрацию).
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const productId = typeof req.query.id === 'string' ? req.query.id : '';
  // Свой товар из админки (#6) узнаём по формату id: каталог из базы здесь не загружается.
  // Если фото у такого id нет, ниже всё равно будет 404
  if (!getProduct(productId) && !isCustomProductId(productId)) return res.status(404).json({ error: 'Photo not found' });

  const db = getDb();
  const token = process.env.BOT_TOKEN;
  if (!db || !token) return res.status(404).json({ error: 'Photo not found' });

  try {
    const fileId = await getProductPhotoFileId(db, productId);
    if (!fileId) return res.status(404).json({ error: 'Photo not found' });
    const photo = await downloadPhoto(token, fileId);
    if (!photo) return res.status(502).json({ error: 'Failed to load photo' });
    res.setHeader('Content-Type', photo.mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Адрес с ?v= меняется при замене фото, поэтому кэш на сутки безопасен
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    return res.status(200).send(Buffer.from(photo.bytes));
  } catch (e) {
    console.error('Failed to load product photo', e);
    return res.status(503).json({ error: 'Failed to load photo' });
  }
}
