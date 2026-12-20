import AppHeader from '@/components/AppHeader';
import CategoryChips from '@/components/CategoryChips';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import { useLang } from '@/context/lang';
import { products } from '@/data/catalog';
import { countLabel } from '@/lib/i18n';

export default function CatalogPage() {
  const { lang, t } = useLang();
  return (
    <Layout title={t('catalog')}>
      <AppHeader title={t('catalog')} subtitle={countLabel(products.length, lang)} />
      <CategoryChips active="all" />
      <div className="pt-4">
        <ProductGrid products={products} />
      </div>
    </Layout>
  );
}
