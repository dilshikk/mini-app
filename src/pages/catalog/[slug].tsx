import { PackageOpen } from 'lucide-react';
import { useRouter } from 'next/router';

import AppHeader from '@/components/AppHeader';
import CategoryChips from '@/components/CategoryChips';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { dishesIn, findCategory, groupOfCategory, parseId } from '@/lib/menu';
import { groupChips, groupTitle } from '@/lib/menu-nav';

/** Категория меню: /catalog/12, где 12 — id категории в админке сайта. */
export default function CategoryPage() {
  const { lang, t } = useLang();
  const menu = useMenu();
  const router = useRouter();
  if (!router.isReady) return null;

  const id = parseId(router.query.slug);
  const category = id === null ? undefined : findCategory(menu, id);
  const group = category ? groupOfCategory(menu, category.id) : undefined;

  // Категорию могли скрыть или удалить в админке, а ссылка осталась
  if (!category || !group) {
    return (
      <Layout title={t('nothing_found')}>
        <AppHeader back title={t('menu')} />
        <EmptyState
          icon={PackageOpen}
          title={t('empty_list')}
          hint={t('empty_list_hint')}
          cta={{ href: '/catalog', label: t('go_menu') }}
        />
      </Layout>
    );
  }

  return (
    <Layout title={category.title[lang]}>
      {/* Заголовок — раздел, активный чипс — категория: как «Завтраки» в макете */}
      <AppHeader back title={groupTitle(group, lang)} />
      <CategoryChips items={groupChips(group, lang)} active={String(category.id)} />
      <div className="pt-4">
        <ProductGrid dishes={dishesIn(menu, category.id)} />
      </div>
    </Layout>
  );
}
