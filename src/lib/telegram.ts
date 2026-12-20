/** Минимальный тип Telegram WebApp — только то, что использует меню. */
export type TgWebApp = {
  initData: string;
  initDataUnsafe: {
    user?: { id: number; language_code?: string };
  };
  ready: () => void;
  expand: () => void;
  BackButton: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
};

/** Объект Telegram WebApp. Скрипт Telegram создаёт его и в обычном браузере (с пустым initData). */
export function getWebApp(): TgWebApp | null {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp ?? null;
}

/** Меню открыто внутри Telegram, а не в обычном браузере. */
export const isInTelegram = (): boolean => Boolean(getWebApp()?.initData);
