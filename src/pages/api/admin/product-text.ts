import type { NextApiRequest, NextApiResponse } from 'next';

import { adminContext } from '@/lib/api-user';
import { loadAdminCatalog } from '@/lib/custom-catalog-store';
import { deleteProductText, isMissingTextsTable, saveProductText } from '@/lib/product-text-store';
import { isCodeProduct, parseTextInput, sameAsBase, type ProductText } from '@/lib/product-texts';

/**
 * POST /api/admin/product-text { initData, productId, text: { name: { ru, uz }, desc: { ru, uz } } } → { product }.
 * Только товары из src/data/catalog.ts: у своих товаров (#6) текст меняется в /api/admin/catalog-product.
 * `text: null` или текст, совпадающий с кодом, — вернуть текст из каталога. 400 { field } — неверное поле.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const ctx = await adminContext(req, res);
  if (!ctx) return;

  const productId = typeof ctx.body.productId === 'string' ? ctx.body.productId : '';
  if (!isCodeProduct(productId)) return res.status(404).json({ error: 'Product not found' });

  const raw = ctx.body.text;
  let text: ProductText | null = null;
  if (raw !== null) {
    const parsed = parseTextInput(raw);
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid text', field: parsed.error });
    // Текст как в коде — правку не храним, товар не помечается «Текст изменён»
    if (!sameAsBase(productId, parsed.value)) text = { productId, ...parsed.value };
  }

  try {
    if (text) await saveProductText(ctx.db, text, ctx.user.id);
    else await deleteProductText(ctx.db, productId);
    // Ответ заменяет товар целиком: цена, фото и правка текста берутся из базы
    const catalog = await loadAdminCatalog(ctx.db);
    const product = catalog.products.find((p) => p.id === productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    return res.status(200).json({ product });
  } catch (e) {
    if (isMissingTextsTable(e)) return res.status(503).json({ error: 'Run pnpm db:migrate (migration 020)' });
    console.error('Failed to save product text', e);
    return res.status(503).json({ error: 'Failed to save product text' });
  }
}
