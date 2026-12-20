import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { pickLang, translate, type Lang, type TKey } from '@/lib/i18n';
import { getWebApp } from '@/lib/telegram';

type LangContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TKey) => string;
};

const LangContext = createContext<LangContextValue | null>(null);
const STORAGE_KEY = 'mado-lang';

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Язык устройства гостя: из Telegram, а в обычном браузере (QR-код на столе) — язык браузера. */
function deviceLanguage(): string | undefined {
  return getWebApp()?.initDataUnsafe?.user?.language_code ?? window.navigator.language;
}

export function LangProvider({ children }: { children: ReactNode }) {
  // Сервер всегда рендерит 'ru', язык гостя читаем после гидратации
  const [lang, setLangState] = useState<Lang>('ru');

  useEffect(() => {
    setLangState(
      pickLang({
        query: new URLSearchParams(window.location.search).get('lang'),
        saved: readSaved(),
        telegram: deviceLanguage(),
      }),
    );
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // приватный режим: выбор действует до закрытия
    }
  }, []);

  const value = useMemo<LangContextValue>(
    () => ({ lang, setLang, t: (key: TKey) => translate(lang, key) }),
    [lang, setLang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LangProvider');
  return ctx;
}
