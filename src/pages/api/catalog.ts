import type { NextApiRequest, NextApiResponse } from 'next';

import type { ProductOverride } from '@/lib/catalog-overrides';
import { EMPTY_CUSTOM_CATALOG, visibleCatalog, type CustomCatalog } from '@/lib/custom-catalog';
import { loadShopCatalog } from '@/lib/custom-catalog-store';
import { getDb } from '@/lib/db';
import { loadProductPhotos } from '@/lib/product-photo-store';
import type { ProductPhoto } from '@/lib/product-photos';
import type { ProductText } from '@/lib/product-texts';

type Data =
  | {
      overrides: ProductOverride[];
      photos: ProductPhoto[];
      custom: CustomCatalog;
      texts: ProductText[];
    }
  | { error: string };

/**
 * GET /api/catalog → меню для мини-приложения: правки цен, список загруженных фото, свои блюда
 * и категории (только видимые), название и описание блюд из кода, изменённые в админке.
 * Публично, без initData. По списку фото меню знает, где показывать фото, без лишних запросов.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const db = getDb();
  if (!db) {
    return res.status(200).json({ overrides: [], photos: [], custom: EMPTY_CUSTOM_CATALOG, texts: [] });
  }

  try {
    const [shop, photos] = await Promise.all([
      loadShopCatalog(db),
      // Без фото меню работает с иллюстрациями: сбой здесь (например, миграция 015 ещё
      // не применена) не должен ломать цены и тексты
      loadProductPhotos(db).catch((e: unknown) => {
        console.error('Failed to load product photos', e);
        return [];
      }),
    ]);
    const custom = visibleCatalog(shop.custom);
    // Скрытые блюда посетители не видят совсем: ни правок цен, ни фото
    const visibleIds = new Set(custom.products.map((p) => p.id));
    const hidden = new Set(shop.custom.products.filter((p) => !visibleIds.has(p.id)).map((p) => p.id));
    // Короткий кэш на CDN
    res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
    return res.status(200).json({
      overrides: shop.overrides.filter((o) => !hidden.has(o.productId)),
      photos: photos.filter((p) => !hidden.has(p.productId)),
      custom,
      // Тексты — только у блюд из кода: скрытых среди них нет
      texts: shop.texts,
    });
  } catch (e) {
    console.error('Failed to load catalog overrides', e);
    return res.status(503).json({ error: 'Failed to load catalog' });
  }
}
