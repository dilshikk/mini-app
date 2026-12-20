import { PackageOpen } from 'lucide-react';
import type { GetStaticPaths, GetStaticProps } from 'next';

import AppHeader from '@/components/AppHeader';
import CategoryChips from '@/components/CategoryChips';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import { useLang } from '@/context/lang';
import { LIST_SLUGS, listTitle, productsFor } from '@/data/catalog';
import { isCustomCategorySlug } from '@/lib/custom-ids';
import { countLabel } from '@/lib/i18n';

type Props = { slug: string };

// Свои категории из админки (#6) появляются без сборки: страница создаётся при первом открытии.
// Список товаров магазин берёт из /api/catalog, поэтому странице база не нужна
export const getStaticPaths: GetStaticPaths = () => ({
  paths: LIST_SLUGS.map((slug) => ({ params: { slug } })),
  fallback: 'blocking',
});

export const getStaticProps: GetStaticProps<Props> = ({ params }) => {
  const slug = String(params?.slug ?? '');
  // Только адреса известного вида: случайные адреса не создают и не кэшируют страницы
  if (slug !== 'all' && !LIST_SLUGS.includes(slug) && !isCustomCategorySlug(slug)) return { notFound: true };
  return { props: { slug } };
};

export default function CategoryPage({ slug }: Props) {
  const { lang, t } = useLang();
  const list = productsFor(slug);
  const title = listTitle(slug, lang);

  return (
    <Layout title={title}>
      <AppHeader back title={title} subtitle={countLabel(list.length, lang)} />
      <CategoryChips active={slug} />
      <div className="pt-4">
        {list.length > 0 ? (
          <ProductGrid products={list} />
        ) : (
          <EmptyState
            icon={PackageOpen}
            title={t('empty_list')}
            hint={t('empty_list_hint')}
            cta={{ href: '/catalog', label: t('go_catalog') }}
          />
        )}
      </div>
    </Layout>
  );
}
