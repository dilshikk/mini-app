import type { NextApiRequest, NextApiResponse } from 'next';

import type { Menu } from '@/lib/menu';
import { getMenu } from '@/lib/menu-source';

/**
 * GET /api/menu → меню с сайта mado.uz в виде для мини-приложения.
 * Запрос к сайту идёт с сервера: браузеру не нужен доступ к другому домену (CORS),
 * а короткий кэш на CDN ускоряет открытие меню.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse<Menu | { error: string }>) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { menu, stale } = await getMenu();
    res.setHeader(
      'Cache-Control',
      stale ? 'public, s-maxage=10, stale-while-revalidate=60' : 'public, s-maxage=60, stale-while-revalidate=300',
    );
    return res.status(200).json(menu);
  } catch (e) {
    console.error('Failed to load the menu from mado.uz', e);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'Failed to load menu' });
  }
}
