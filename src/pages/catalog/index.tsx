import AppHeader from '@/components/AppHeader';
import CategoryChips from '@/components/CategoryChips';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import Section from '@/components/Section';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { countLabel } from '@/lib/i18n';
import { dishesIn, orderedCategories } from '@/lib/menu';

/** Всё меню по категориям. */
export default function CatalogPage() {
  const { lang, t } = useLang();
  const menu = useMenu();
  return (
    <Layout title={t('menu')}>
      <AppHeader title={t('menu')} subtitle={countLabel(menu.dishes.length, lang)} />
      <CategoryChips active="all" />
      {orderedCategories(menu).map((c) => {
        const dishes = dishesIn(menu, c.id);
        return (
          <Section key={c.id} title={c.title[lang]} href={`/catalog/${c.id}`} linkLabel={countLabel(dishes.length, lang)}>
            <ProductGrid dishes={dishes} />
          </Section>
        );
      })}
    </Layout>
  );
}
