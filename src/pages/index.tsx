import { UtensilsCrossed } from 'lucide-react';
import Link from 'next/link';

import AppHeader from '@/components/AppHeader';
import CategoryChips from '@/components/CategoryChips';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductCard from '@/components/ProductCard';
import ProductGrid from '@/components/ProductGrid';
import ProductImage from '@/components/ProductImage';
import SearchBar from '@/components/SearchBar';
import Section from '@/components/Section';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { countLabel } from '@/lib/i18n';
import { categoryCover, dishesIn, groupCategories, type MenuDish } from '@/lib/menu';

function DishRow({ kicker, title, dishes }: { kicker?: string; title: string; dishes: MenuDish[] }) {
  return (
    <Section kicker={kicker} title={title}>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
        {dishes.map((dish) => (
          <ProductCard key={dish.id} dish={dish} className="w-44 shrink-0" />
        ))}
      </div>
    </Section>
  );
}

export default function Home() {
  const { lang, t } = useLang();
  const menu = useMenu();
  const signature = menu.dishes.filter((dish) => dish.isSignature).slice(0, 12);
  const fresh = menu.dishes.filter((dish) => dish.isNew && !dish.isSignature).slice(0, 12);
  const groups = groupCategories(menu);

  if (menu.dishes.length === 0) {
    return (
      <Layout>
        <AppHeader />
        <EmptyState icon={UtensilsCrossed} title={t('empty_list')} hint={t('empty_list_hint')} />
      </Layout>
    );
  }

  return (
    <Layout>
      <AppHeader />
      <SearchBar />

      <div className="pt-4">
        <CategoryChips active="" />
      </div>

      {signature.length > 0 && <DishRow kicker={t('signature')} title={t('signature_title')} dishes={signature} />}
      {fresh.length > 0 && <DishRow title={t('new_title')} dishes={fresh} />}

      {groups.map((group) => (
        <Section
          key={group.section?.id ?? 'other'}
          title={group.section ? group.section.title[lang] : groups.length > 1 ? t('other') : t('categories')}
        >
          <div className="grid grid-cols-2 gap-3">
            {group.categories.map((c) => (
              <Link
                key={c.id}
                href={`/catalog/${c.id}`}
                className="flex items-center gap-3 overflow-hidden rounded-2xl bg-white p-2 pr-3 shadow-card"
              >
                <ProductImage src={categoryCover(menu, c)} alt="" className="h-12 w-12 shrink-0 rounded-xl" iconClassName="h-6 w-6" />
                <span className="min-w-0">
                  <span className="line-clamp-2 text-[13px] font-semibold leading-tight">{c.title[lang]}</span>
                  <span className="block text-[11px] text-cocoa-500">{countLabel(dishesIn(menu, c.id).length, lang)}</span>
                </span>
              </Link>
            ))}
          </div>
        </Section>
      ))}

      <Section title={t('menu')} href="/catalog" linkLabel={t('see_all')}>
        <ProductGrid dishes={menu.dishes.slice(0, 6)} />
      </Section>
    </Layout>
  );
}
