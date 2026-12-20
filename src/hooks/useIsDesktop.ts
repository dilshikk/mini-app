import { useSyncExternalStore } from 'react';

/** То же, что `lg:` в Tailwind: с этой ширины админка показывает таблицы и боковое меню. */
const QUERY = '(min-width: 1024px)';

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

/**
 * Широкий экран (компьютер). На сервере и при первом рендере — false (вид для телефона),
 * затем значение из matchMedia. Так в DOM только одно представление, а не оба со скрытием через CSS.
 */
export const useIsDesktop = (): boolean =>
  useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
