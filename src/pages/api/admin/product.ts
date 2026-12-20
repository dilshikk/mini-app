import type { NextApiRequest, NextApiResponse } from 'next';

import { getProduct } from '@/data/catalog';
import { deleteOverride, saveOverride } from '@/lib/admin-products';
import { adminContext } from '@/lib/api-user';
import { parseOverride } from '@/lib/catalog-overrides';
import { loadAdminCatalog, loadShopCatalog } from '@/lib/custom-catalog-store';

/**
 * POST /api/admin/product { initData, productId, override } → товар после изменения.
 * `override: null` — вернуть значения из каталога. Работает и для своих товаров из админки (#6).
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const ctx = await adminContext(req, res);
  if (!ctx) return;

  const productId = typeof ctx.body.productId === 'string' ? ctx.body.productId : '';
  try {
    // Свои товары из админки появляются в каталоге только после загрузки из базы
    await loadShopCatalog(ctx.db);
  } catch (e) {
    console.error('Failed to load catalog', e);
    return res.status(503).json({ error: 'Failed to load catalog' });
  }
  const existing = getProduct(productId);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  const raw = ctx.body.override;
  const override = raw === null ? null : parseOverride(raw && typeof raw === 'object' ? { ...raw, productId } : null);
  if (raw !== null && !override) return res.status(400).json({ error: 'Invalid price or stock' });

  try {
    if (override) await saveOverride(ctx.db, override, ctx.user.id);
    else await deleteOverride(ctx.db, productId);
    // Ответ заменяет товар целиком: фото и данные своего товара должны остаться в нём
    const catalog = await loadAdminCatalog(ctx.db);
    const product = catalog.products.find((p) => p.id === productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    return res.status(200).json({ product });
  } catch (e) {
    console.error('Failed to save product', e);
    return res.status(503).json({ error: 'Failed to save product' });
  }
}
