import Link from 'next/link';

import AppHeader from '@/components/AppHeader';
import CategoryChips from '@/components/CategoryChips';
import Layout from '@/components/Layout';
import ProductArt from '@/components/ProductArt';
import ProductCard from '@/components/ProductCard';
import ProductGrid from '@/components/ProductGrid';
import SearchBar from '@/components/SearchBar';
import Section from '@/components/Section';
import { useLang } from '@/context/lang';
import { categories, productsFor, products } from '@/data/catalog';
import { countLabel } from '@/lib/i18n';

export default function Home() {
  const { lang, t } = useLang();
  const popular = products.filter((p) => p.popular);

  return (
    <Layout>
      <AppHeader />
      <SearchBar />

      <div className="pt-4">
        <CategoryChips active="" />
      </div>

      {popular.length > 0 && (
        <Section kicker={t('popular')} title={t('bestsellers')}>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {popular.map((p) => (
              <ProductCard key={p.id} product={p} className="w-44 shrink-0" />
            ))}
          </div>
        </Section>
      )}

      <Section title={t('categories')}>
        <div className="grid grid-cols-2 gap-3">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/catalog/${c.slug}`}
              className="flex items-center gap-3 overflow-hidden rounded-2xl bg-white p-2 pr-3 shadow-card"
            >
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                <ProductArt art={c.art} from={c.from} to={c.to} alt="" iconClassName="h-6 w-6" />
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-[13px] font-semibold leading-tight">{c.title[lang]}</span>
                <span className="text-[11px] text-cocoa-500">{countLabel(productsFor(c.slug).length, lang)}</span>
              </span>
            </Link>
          ))}
        </div>
      </Section>

      <Section title={t('catalog')} href="/catalog" linkLabel={t('see_all')}>
        <ProductGrid products={products.slice(0, 6)} />
      </Section>
    </Layout>
  );
}
