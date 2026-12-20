import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { useLang } from '@/context/lang';
import { useBackButton } from '@/hooks/useBackButton';
import { useGoBack } from '@/hooks/useGoBack';
import { getWebApp } from '@/lib/telegram';

import LangToggle from './LangToggle';

type Props = { title?: string; subtitle?: ReactNode; back?: boolean };

/** Шапка страницы. На внутренних страницах включает кнопку «Назад». */
export default function AppHeader({ title, subtitle, back = false }: Props) {
  const { t } = useLang();
  const goBack = useGoBack();
  useBackButton(back);

  return (
    <header className="flex items-center gap-3 pb-4 pt-3">
      {/* В Telegram «Назад» — нативная кнопка в шапке мини-приложения */}
      {back && !getWebApp() && (
        <button
          type="button"
          onClick={() => void goBack()}
          aria-label={t('back')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-card"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        {title ? (
          <h1 className="truncate text-xl font-extrabold leading-tight">{title}</h1>
        ) : (
          <Link href="/" className="text-xl font-black tracking-tight">
            UNICOM <span className="text-rust">MARKET</span>
          </Link>
        )}
        {subtitle && <p className="text-[13px] text-cocoa-500">{subtitle}</p>}
      </div>
      <LangToggle />
    </header>
  );
}
