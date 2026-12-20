import type { NextApiRequest, NextApiResponse } from 'next';

import { getCategory } from '@/data/catalog';
import { adminContext } from '@/lib/api-user';
import { parseProductDetails, parseStartValues } from '@/lib/custom-catalog';
import {
  insertCustomProduct,
  isMissingCatalogTables,
  loadAdminCatalog,
  loadShopCatalog,
  updateCustomProduct,
} from '@/lib/custom-catalog-store';
import { isCustomProductId } from '@/lib/custom-ids';

/**
 * Свой товар (задача #6). Только администраторы (ADMIN_IDS).
 * POST { initData, id: null, product: { category, name, desc, volume, packSize, price, stock, hidden } } → создать.
 * POST { initData, id: 'c-…', product: { category, name, desc, volume, packSize, hidden } } → изменить.
 * Цена и остаток после создания меняются обычной правкой (/api/admin/product).
 * Ответ — весь список товаров админки (как /api/admin/products). 400 { field } — неверное поле.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const ctx = await adminContext(req, res);
  if (!ctx) return;

  const rawId = ctx.body.id;
  const creating = rawId === undefined || rawId === null;
  const id = isCustomProductId(rawId) ? rawId : null;
  if (!creating && !id) return res.status(404).json({ error: 'Product not found' });

  try {
    const shop = await loadShopCatalog(ctx.db);
    // Категория — из кода или своя, в том числе скрытая: каталог только что применён целиком
    const details = parseProductDetails(ctx.body.product, (slug) => Boolean(getCategory(slug)));
    if (!details.ok) return res.status(400).json({ error: 'Invalid product', field: details.error });

    if (!id) {
      const start = parseStartValues(ctx.body.product);
      if (!start.ok) return res.status(400).json({ error: 'Invalid product', field: start.error });
      await insertCustomProduct(ctx.db, { ...details.value, ...start.value }, ctx.user.id);
    } else {
      // Товары из кода здесь не меняются: у них только цена, остаток и фото
      if (!shop.custom.products.some((p) => p.id === id)) return res.status(404).json({ error: 'Product not found' });
      await updateCustomProduct(ctx.db, id, details.value, ctx.user.id);
    }
    return res.status(200).json(await loadAdminCatalog(ctx.db));
  } catch (e) {
    if (isMissingCatalogTables(e)) return res.status(503).json({ error: 'Run pnpm db:migrate (migration 019)' });
    console.error('Failed to save custom product', e);
    return res.status(503).json({ error: 'Failed to save product' });
  }
}
