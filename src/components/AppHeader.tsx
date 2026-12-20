import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { useLang } from '@/context/lang';
import { useBackButton } from '@/hooks/useBackButton';
import { useGoBack } from '@/hooks/useGoBack';
import { isInTelegram } from '@/lib/telegram';

import Brand from './Brand';
import LangToggle from './LangToggle';

type Props = { title?: string; subtitle?: ReactNode; back?: boolean };

/** Шапка страницы. На внутренних страницах — стрелка «Назад», на главных — выбор языка. */
export default function AppHeader({ title, subtitle, back = false }: Props) {
  const { t } = useLang();
  const goBack = useGoBack();
  useBackButton(back);

  return (
    <header className="flex items-center gap-1 pb-4 pt-4">
      {/* В Telegram «Назад» — нативная кнопка в шапке мини-приложения */}
      {back && !isInTelegram() && (
        <button
          type="button"
          onClick={() => void goBack()}
          aria-label={t('back')}
          className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:bg-navy-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        {title ? (
          <h1 className="truncate text-xl font-bold leading-tight">{title}</h1>
        ) : (
          <Link href="/">
            <Brand className="text-[26px] leading-none" />
          </Link>
        )}
        {subtitle && <p className="text-[13px] text-navy-500">{subtitle}</p>}
      </div>
      {!back && <LangToggle />}
    </header>
  );
}
