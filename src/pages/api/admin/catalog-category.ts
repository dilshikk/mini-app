import type { NextApiRequest, NextApiResponse } from 'next';

import { adminContext } from '@/lib/api-user';
import { parseCategoryInput } from '@/lib/custom-catalog';
import {
  insertCustomCategory,
  isMissingCatalogTables,
  loadAdminCatalog,
  updateCustomCategory,
} from '@/lib/custom-catalog-store';
import { isCustomCategorySlug } from '@/lib/custom-ids';

/**
 * Своя категория (задача #6). Только администраторы (ADMIN_IDS).
 * POST { initData, slug: null, category: { title: { ru, uz }, hidden } } → создать.
 * POST { initData, slug: 'cat-…', category } → изменить название или скрыть.
 * Ответ — весь список товаров админки (как /api/admin/products). 400 { field } — неверное поле.
 * Удаления нет: товары и заказы ссылаются на категорию, её можно только скрыть.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const ctx = await adminContext(req, res);
  if (!ctx) return;

  const parsed = parseCategoryInput(ctx.body.category);
  if (!parsed.ok) return res.status(400).json({ error: 'Invalid category', field: parsed.error });

  const rawSlug = ctx.body.slug;
  const creating = rawSlug === undefined || rawSlug === null;
  const slug = isCustomCategorySlug(rawSlug) ? rawSlug : null;
  if (!creating && !slug) return res.status(404).json({ error: 'Category not found' });

  try {
    if (!slug) {
      await insertCustomCategory(ctx.db, parsed.value, ctx.user.id);
    } else if (!(await updateCustomCategory(ctx.db, slug, parsed.value, ctx.user.id))) {
      return res.status(404).json({ error: 'Category not found' });
    }
    return res.status(200).json(await loadAdminCatalog(ctx.db));
  } catch (e) {
    if (isMissingCatalogTables(e)) return res.status(503).json({ error: 'Run pnpm db:migrate (migration 019)' });
    console.error('Failed to save category', e);
    return res.status(503).json({ error: 'Failed to save category' });
  }
}
