import { AlertCircle, RotateCw } from 'lucide-react';

import { useLang } from '@/context/lang';

/** Ошибка загрузки с кнопкой «Повторить». */
export default function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-navy-200/70 bg-white px-6 py-10 text-center">
      <AlertCircle className="h-10 w-10 text-rust" strokeWidth={1.6} />
      <p className="text-sm font-semibold text-navy-600">{t('load_error')}</p>
      <button
        type="button"
        onClick={onRetry}
        className="flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white"
      >
        <RotateCw className="h-4 w-4" />
        {t('retry')}
      </button>
    </div>
  );
}
