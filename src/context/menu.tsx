import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import Brand from '@/components/Brand';
import LoadError from '@/components/LoadError';
import { isMenu, type Menu } from '@/lib/menu';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ok'; menu: Menu };

const MenuContext = createContext<Menu | null>(null);
const TIMEOUT_MS = 12_000;
// Ссылки Next дополняет префиксом сам, а fetch — нет: меню живёт на mado.uz/qr/menu
const MENU_API = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/api/menu`;

async function fetchMenu(signal: AbortSignal): Promise<Menu | null> {
  try {
    const res = await fetch(MENU_API, { signal });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return isMenu(data) ? data : null;
  } catch {
    return null;
  }
}

/** Загружает меню один раз при открытии. Пока грузится — заставка, при ошибке — «Повторить». */
export function MenuProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    setState({ status: 'loading' });
    void fetchMenu(controller.signal).then((menu) => {
      if (active) setState(menu ? { status: 'ok', menu } : { status: 'error' });
    });
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Brand className="animate-pulse text-3xl" />
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 text-center">
        <Brand className="text-3xl" />
        <LoadError onRetry={() => setAttempt((n) => n + 1)} />
      </div>
    );
  }
  return <MenuContext.Provider value={state.menu}>{children}</MenuContext.Provider>;
}

export function useMenu(): Menu {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error('useMenu must be used inside MenuProvider');
  return ctx;
}
