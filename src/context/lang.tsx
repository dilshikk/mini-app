import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { translate, type Lang, type TKey } from '@/lib/i18n';
import { getWebApp } from '@/lib/telegram';

type LangContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TKey) => string;
};

const LangContext = createContext<LangContextValue | null>(null);
const STORAGE_KEY = 'unicom-lang';

export function LangProvider({ children }: { children: ReactNode }) {
  // Сервер всегда рендерит 'ru', выбор пользователя читаем после гидратации
  const [lang, setLangState] = useState<Lang>('ru');

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ru' || saved === 'uz') {
      setLangState(saved);
      return;
    }
    if (getWebApp()?.initDataUnsafe.user?.language_code === 'uz') setLangState('uz');
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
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
