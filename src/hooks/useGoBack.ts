import { useRouter } from 'next/router';
import { useCallback } from 'react';

import { backAction, historyKey } from '@/lib/back-navigation';

/** Ключ первой записи истории в этой сессии; undefined — ещё не запомнен. */
let entryKey: string | null | undefined;

/** Запоминает первую страницу сессии. Вызывается один раз при запуске приложения (_app). */
export function rememberEntry() {
  if (entryKey === undefined) entryKey = historyKey(window.history.state);
}

/** «Назад»: по истории, а с первой страницы — к родительскому экрану. */
export function useGoBack() {
  const router = useRouter();
  return useCallback(async () => {
    rememberEntry();
    const action = backAction(historyKey(window.history.state), entryKey ?? null, window.history.length, router.pathname);
    if (action.kind === 'history') {
      router.back();
      return;
    }
    await router.replace(action.to);
    // Родитель заменил первую запись — теперь начало истории он
    entryKey = historyKey(window.history.state);
  }, [router]);
}
