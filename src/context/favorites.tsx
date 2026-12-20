import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  FAVORITES_KEY,
  FAVORITES_MAX_AGE,
  parseFavorites,
  readCookie,
  serializeFavorites,
  toggleFavorite,
} from '@/lib/favorites';

type FavoritesContextValue = {
  ids: number[];
  /** false до чтения сохранённого избранного в браузере */
  ready: boolean;
  has: (id: number) => boolean;
  toggle: (id: number) => void;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function load(): number[] {
  const fromCookie = parseFavorites(readCookie(document.cookie, FAVORITES_KEY));
  if (fromCookie.length > 0) return fromCookie;
  try {
    return parseFavorites(window.localStorage.getItem(FAVORITES_KEY));
  } catch {
    return [];
  }
}

function save(ids: number[]) {
  const value = serializeFavorites(ids);
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${FAVORITES_KEY}=${value}; Max-Age=${FAVORITES_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  try {
    window.localStorage.setItem(FAVORITES_KEY, value);
  } catch {
    // приватный режим: остаётся cookie
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  // Сервер не знает избранного гостя: читаем после гидратации
  const [ids, setIds] = useState<number[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setIds(load());
    setReady(true);
  }, []);

  const toggle = useCallback((id: number) => {
    setIds((prev) => {
      const next = toggleFavorite(prev, id);
      save(next);
      return next;
    });
  }, []);

  const value = useMemo<FavoritesContextValue>(() => {
    const set = new Set(ids);
    return { ids, ready, has: (id) => set.has(id), toggle };
  }, [ids, ready, toggle]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
