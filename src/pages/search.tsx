import { SearchX } from 'lucide-react';
import { useRouter } from 'next/router';

import AppHeader from '@/components/AppHeader';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductGrid from '@/components/ProductGrid';
import SearchBar from '@/components/SearchBar';
import Section from '@/components/Section';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { countLabel } from '@/lib/i18n';
import { popularDishes, searchDishes } from '@/lib/menu';

const POPULAR_COUNT = 12;

export default function SearchPage() {
  const { lang, t } = useLang();
  const menu = useMenu();
  const router = useRouter();
  const q = typeof router.query.q === 'string' ? router.query.q : '';
  const results = searchDishes(menu, q);
  // Пока запрос не введён, показываем популярные блюда вместо пустого экрана
  const popular = q ? [] : popularDishes(menu, POPULAR_COUNT);

  return (
    <Layout title={t('search')}>
      <AppHeader title={q ? t('search_results') : t('search')} subtitle={q ? countLabel(results.length, lang) : undefined} />
      {/* key сбрасывает поле при смене запроса в адресе */}
      <SearchBar key={q} initial={q} autoFocus={!q} />
      <div className="pt-4">
        {!q && popular.length > 0 && (
          <Section title={t('popular')}>
            <ProductGrid dishes={popular} />
          </Section>
        )}
        {q && results.length === 0 && (
          <EmptyState
            icon={SearchX}
            title={t('nothing_found')}
            hint={t('nothing_found_hint')}
            cta={{ href: '/catalog', label: t('go_menu') }}
          />
        )}
        {results.length > 0 && <ProductGrid dishes={results} />}
      </div>
    </Layout>
  );
}
