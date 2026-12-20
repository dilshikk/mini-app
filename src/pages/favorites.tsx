import { Heart } from 'lucide-react';

import AppHeader from '@/components/AppHeader';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import { useFavorites } from '@/context/favorites';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { favoriteDishes } from '@/lib/favorites';
import { countLabel } from '@/lib/i18n';

/** Избранное гостя: блюда, отмеченные сердечком, новые сверху. */
export default function FavoritesPage() {
  const { lang, t } = useLang();
  const menu = useMenu();
  const { ids, ready } = useFavorites();
  const dishes = favoriteDishes(menu, ids);

  return (
    <Layout title={t('favorites')}>
      <AppHeader title={t('favorites')} subtitle={dishes.length > 0 ? countLabel(dishes.length, lang) : undefined} />
      {/* До чтения сохранённого избранного ничего не показываем, чтобы не мигала пустая страница */}
      {ready && dishes.length === 0 && (
        <EmptyState
          icon={Heart}
          title={t('favorites_empty')}
          hint={t('favorites_empty_hint')}
          cta={{ href: '/catalog', label: t('go_menu') }}
        />
      )}
      {dishes.length > 0 && (
        <div className="pt-2">
          <ProductGrid dishes={dishes} />
        </div>
      )}
    </Layout>
  );
}
