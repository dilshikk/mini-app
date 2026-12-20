import { SearchX } from 'lucide-react';

import AppHeader from '@/components/AppHeader';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import { useLang } from '@/context/lang';

export default function NotFound() {
  const { t } = useLang();
  return (
    <Layout title="404">
      <AppHeader />
      <EmptyState
        icon={SearchX}
        title={t('page_not_found')}
        hint={t('empty_list_hint')}
        cta={{ href: '/catalog', label: t('go_menu') }}
      />
    </Layout>
  );
}
