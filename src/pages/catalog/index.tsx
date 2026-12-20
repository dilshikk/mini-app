import { PackageOpen } from 'lucide-react';
import { useRouter } from 'next/router';

import AppHeader from '@/components/AppHeader';
import CategoryChips from '@/components/CategoryChips';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import Section from '@/components/Section';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { countLabel } from '@/lib/i18n';
import { dishesIn, findGroup, groupCategories, groupKey, type MenuCategory } from '@/lib/menu';
import { groupChips, groupTitle, sectionHref, type Chip } from '@/lib/menu-nav';

/**
 * Меню. /catalog — все разделы, /catalog?section=food — один раздел
 * с чипсами его категорий (как «Завтраки» в макете).
 */
export default function CatalogPage() {
  const { lang, t } = useLang();
  const menu = useMenu();
  const router = useRouter();
  if (!router.isReady) return null;

  const key = typeof router.query.section === 'string' ? router.query.section : '';
  const group = key ? findGroup(menu, key) : undefined;

  const categorySections = (categories: MenuCategory[]) =>
    categories.map((c) => {
      const dishes = dishesIn(menu, c.id);
      return (
        <Section key={c.id} title={c.title[lang]} href={`/catalog/${c.id}`} linkLabel={countLabel(dishes.length, lang)}>
          <ProductGrid dishes={dishes} />
        </Section>
      );
    });

  // Раздел могли скрыть в админке, а ссылка осталась
  if (key && !group) {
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

  if (group) {
    const title = groupTitle(group, lang);
    return (
      <Layout title={title}>
        <AppHeader back title={title} />
        <CategoryChips items={groupChips(group, lang)} active="all" />
        {categorySections(group.categories)}
      </Layout>
    );
  }

  const groups = groupCategories(menu);
  const chips: Chip[] = [
    { key: 'all', href: '/catalog', label: t('all') },
    ...groups.map((g) => ({ key: groupKey(g), href: sectionHref(g), label: groupTitle(g, lang) })),
    { key: 'favorites', href: '/favorites', label: t('favorites'), icon: 'heart' },
  ];

  return (
    <Layout title={t('menu')}>
      <AppHeader title={t('menu')} />
      <CategoryChips items={chips} active="all" />
      {categorySections(groups.flatMap((g) => g.categories))}
    </Layout>
  );
}
