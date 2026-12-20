import { Send } from 'lucide-react';

import { useLang } from '@/context/lang';
import { openBot } from '@/lib/telegram';

import LangToggle from './LangToggle';

/** Экран для тех, кто открыл ссылку вне Telegram или с невалидной подписью. */
export default function OpenInTelegram() {
  const { t } = useLang();
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="absolute right-4 top-4">
        <LangToggle />
      </div>
      <span className="text-3xl font-black tracking-tight">
        UNICOM <span className="text-rust">MARKET</span>
      </span>
      <h1 className="text-xl font-bold">{t('open_in_telegram')}</h1>
      <p className="text-sm text-cocoa-500">{t('open_in_telegram_hint')}</p>
      <button
        type="button"
        onClick={openBot}
        className="flex items-center gap-2 rounded-2xl bg-cocoa px-6 py-3 font-semibold text-white shadow-pop"
      >
        <Send className="h-4 w-4" />
        {t('open_bot')}
      </button>
    </div>
  );
}
