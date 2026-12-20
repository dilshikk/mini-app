import { PackageOpen } from 'lucide-react';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';

import AppHeader from '@/components/AppHeader';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import PriceTag from '@/components/PriceTag';
import ProductCard from '@/components/ProductCard';
import ProductImage from '@/components/ProductImage';
import Section from '@/components/Section';
import { useLang } from '@/context/lang';
import { getCategory, getProduct, products, productSpecs } from '@/data/catalog';
import { isCustomProductId } from '@/lib/custom-ids';
import { formatNumber } from '@/lib/format';

type Props = { id: string };

// Блюда из админки появляются без сборки: страница создаётся при первом открытии.
// Данные блюда меню берёт из /api/catalog, поэтому странице база не нужна
export const getStaticPaths: GetStaticPaths = () => ({
  paths: products.map((p) => ({ params: { id: p.id } })),
  fallback: 'blocking',
});

export const getStaticProps: GetStaticProps<Props> = ({ params }) => {
  const id = String(params?.id ?? '');
  // Только адреса известного вида: случайные адреса не создают и не кэшируют страницы
  if (!getProduct(id) && !isCustomProductId(id)) return { notFound: true };
  return { props: { id } };
};

export default function ProductPage({ id }: Props) {
  const { lang, t } = useLang();

  // Блюда может не быть: его скрыли или ссылка устарела
  const product = getProduct(id);
  if (!product) {
    return (
      <Layout title={t('nothing_found')}>
        <AppHeader back title={t('catalog')} />
        <EmptyState
          icon={PackageOpen}
          title={t('nothing_found')}
          hint={t('nothing_found_hint')}
          cta={{ href: '/catalog', label: t('go_catalog') }}
        />
      </Layout>
    );
  }

  const category = getCategory(product.category);
  const name = product.name[lang];
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 6);
  const specs = productSpecs(product, lang, formatNumber);
  const desc = product.desc[lang];

  return (
    <Layout title={name}>
      <AppHeader back title={category?.title[lang] ?? t('catalog')} />

      <div className="relative aspect-square overflow-hidden rounded-[28px] shadow-card">
        {/* key: при переходе к похожему блюду сбрасываем список неудавшихся адресов */}
        <ProductImage key={product.id} productId={product.id} alt={name} className="h-full w-full" iconClassName="h-28 w-28" eager />
      </div>

      <div className="pt-5">
        {category && (
          <Link href={`/catalog/${category.slug}`} className="text-[12px] font-bold uppercase tracking-widest text-rust">
            {category.title[lang]}
          </Link>
        )}
        <h1 className="pt-1 text-2xl font-extrabold leading-tight">{name}</h1>
        <div className="pt-3">
          <PriceTag product={product} size="lg" />
        </div>
      </div>

      {(desc || specs.length > 0) && (
        <div className="mt-4 rounded-3xl bg-white p-4 shadow-card">
          {desc && (
            <>
              <h2 className="pb-2 font-bold">{t('description')}</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-cocoa-600">{desc}</p>
            </>
          )}
          {specs.length > 0 && (
            <dl className="mt-4 divide-y divide-cocoa-100">
              {specs.map((row) => (
                <div key={row.label} className="flex justify-between gap-4 py-2 text-sm">
                  <dt className="text-cocoa-500">{row.label}</dt>
                  <dd className="text-right font-semibold">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}

      {related.length > 0 && (
        <Section title={t('related')}>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} className="w-44 shrink-0" />
            ))}
          </div>
        </Section>
      )}
    </Layout>
  );
}
