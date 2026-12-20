import { PackageOpen } from 'lucide-react';
import { useRouter } from 'next/router';

import AppHeader from '@/components/AppHeader';
import CategoryChips from '@/components/CategoryChips';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { countLabel } from '@/lib/i18n';
import { dishesIn, findCategory, parseId } from '@/lib/menu';

/** Категория меню: /catalog/12, где 12 — id категории в админке сайта. */
export default function CategoryPage() {
  const { lang, t } = useLang();
  const menu = useMenu();
  const router = useRouter();
  if (!router.isReady) return null;

  const id = parseId(router.query.slug);
  const category = id === null ? undefined : findCategory(menu, id);

  // Категорию могли скрыть или удалить в админке, а ссылка осталась
  if (!category) {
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

  const title = category.title[lang];
  const list = dishesIn(menu, category.id);

  return (
    <Layout title={title}>
      <AppHeader back title={title} subtitle={countLabel(list.length, lang)} />
      <CategoryChips active={String(category.id)} />
      <div className="pt-4">
        <ProductGrid dishes={list} />
      </div>
    </Layout>
  );
}
