import { UtensilsCrossed } from 'lucide-react';

import AppHeader from '@/components/AppHeader';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import SearchBar from '@/components/SearchBar';
import Section from '@/components/Section';
import SectionCard from '@/components/SectionCard';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { groupCategories, groupCover, groupKey, popularDishes } from '@/lib/menu';
import { groupTitle, sectionHref } from '@/lib/menu-nav';

const POPULAR_COUNT = 6;

/** Главная: поиск, разделы меню (Еда, Напитки, Десерты) и «Популярное». */
export default function Home() {
  const { lang, t } = useLang();
  const menu = useMenu();

  if (menu.dishes.length === 0) {
    return (
      <Layout>
        <AppHeader />
        <EmptyState icon={UtensilsCrossed} title={t('empty_list')} hint={t('empty_list_hint')} />
      </Layout>
    );
  }

  const groups = groupCategories(menu);
  const popular = popularDishes(menu, POPULAR_COUNT);

  return (
    <Layout>
      <AppHeader />
      <SearchBar />

      <div className="flex flex-col gap-3 pt-4">
        {groups.map((group) => (
          <SectionCard
            key={groupKey(group)}
            href={sectionHref(group)}
            title={groupTitle(group, lang)}
            subtitle={group.categories
              .slice(0, 3)
              .map((c) => c.title[lang].toLocaleLowerCase(lang))
              .join(', ')}
            image={groupCover(menu, group)}
          />
        ))}
      </div>

      {popular.length > 0 && (
        <Section title={t('popular')}>
          <ProductGrid dishes={popular} />
        </Section>
      )}
    </Layout>
  );
}
