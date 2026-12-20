import { PackageSearch } from 'lucide-react';

import AppHeader from '@/components/AppHeader';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import { useLang } from '@/context/lang';

export default function NotFound() {
  const { lang, t } = useLang();
  return (
    <Layout title="404">
      <AppHeader />
      <EmptyState
        icon={PackageSearch}
        title={lang === 'uz' ? 'Sahifa topilmadi' : 'Страница не найдена'}
        hint={t('empty_list_hint')}
        cta={{ href: '/catalog', label: t('go_catalog') }}
      />
    </Layout>
  );
}
