import { KeyRound, PackageX, Send, ShieldAlert } from 'lucide-react';

import { useLang } from '@/context/lang';
import { adminLoginText } from '@/lib/admin-login-texts';
import type { ApiFailure } from '@/lib/api-client';
import { BOT_URL, getWebApp } from '@/lib/telegram';

import EmptyState from './EmptyState';
import LoadError from './LoadError';

/** Экраны админки для всех неуспешных ответов API. */
export default function AdminState({ status, onRetry }: { status: ApiFailure; onRetry: () => void }) {
  const { t, lang } = useLang();

  if (status === 'no-user') {
    // Обычный браузер без сессии: вход по одноразовой ссылке от бота (#55)
    if (!getWebApp()?.initData) {
      return (
        <EmptyState
          icon={KeyRound}
          title={adminLoginText('login_required', lang)}
          hint={adminLoginText('login_required_hint', lang)}
          cta={{ href: BOT_URL, label: t('open_bot') }}
        />
      );
    }
    return <EmptyState icon={Send} title={t('open_in_telegram')} hint={t('profile_tg_hint')} cta={{ href: BOT_URL, label: t('open_bot') }} />;
  }
  if (status === 'forbidden') {
    const id = getWebApp()?.initDataUnsafe.user?.id;
    const hint = id ? `${t('admin_forbidden_hint')} ${t('admin_your_id')}: ${id}` : t('admin_forbidden_hint');
    return <EmptyState icon={ShieldAlert} title={t('admin_forbidden')} hint={hint} cta={{ href: '/', label: t('home') }} />;
  }
  if (status === 'not-found') {
    return (
      <EmptyState
        icon={PackageX}
        title={t('order_not_found')}
        hint={t('order_not_found_hint')}
        cta={{ href: '/admin', label: t('admin_orders') }}
      />
    );
  }
  return <LoadError onRetry={onRetry} />;
}
