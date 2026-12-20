/**
 * Куда ведёт «Назад». Без браузера: решения тестируются отдельно (tests/back-navigation.test.ts).
 */

/** Родитель, если просто отбросить последний сегмент нельзя: такой страницы нет. */
const PARENT_OVERRIDES: Record<string, string> = {
  '/product': '/catalog',
  '/profile/orders': '/profile',
  '/admin/orders': '/admin',
};

/** Родительский экран: «/product/[id]» → «/catalog», «/admin/support/[id]» → «/admin/support». */
export function parentPath(pathname: string): string {
  const parts = pathname.split(/[?#]/)[0].split('/').filter(Boolean);
  parts.pop();
  const parent = `/${parts.join('/')}`;
  return PARENT_OVERRIDES[parent] ?? parent;
}

export type BackAction = { kind: 'history' } | { kind: 'replace'; to: string };

/**
 * Шаг назад по истории или переход к родительскому экрану.
 * Первая страница сессии (открыта по ссылке из бота) — истории внутри приложения нет,
 * router.back() вывел бы из мини-приложения или ничего бы не сделал.
 * Ключи — history.state.key, который Next.js ставит каждой записи; без них — длина истории.
 */
export function backAction(
  currentKey: string | null,
  entryKey: string | null,
  historyLength: number,
  pathname: string,
): BackAction {
  const canGoBack = currentKey !== null && entryKey !== null ? currentKey !== entryKey : historyLength > 1;
  return canGoBack ? { kind: 'history' } : { kind: 'replace', to: parentPath(pathname) };
}

/** Ключ записи истории Next.js; null — его нет. */
export function historyKey(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'key' in state && typeof state.key === 'string') return state.key;
  return null;
}
