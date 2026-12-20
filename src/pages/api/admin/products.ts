import type { NextApiRequest, NextApiResponse } from 'next';

import { adminContext } from '@/lib/api-user';
import { loadAdminCatalog } from '@/lib/custom-catalog-store';

/**
 * POST /api/admin/products { initData } → товары каталога с правками и фото,
 * категории (из кода и свои, задача #6) и свои товары и категории со скрытыми.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const ctx = await adminContext(req, res);
  if (!ctx) return;

  try {
    return res.status(200).json(await loadAdminCatalog(ctx.db));
  } catch (e) {
    console.error('Failed to load products', e);
    return res.status(503).json({ error: 'Failed to load products' });
  }
}
