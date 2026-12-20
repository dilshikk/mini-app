import { useCallback, useEffect, useState } from 'react';

import { postApi, type ApiResult } from '@/lib/api-client';

export type Remote<T> = { status: 'loading' } | ApiResult<T>;

/**
 * Данные из API с initData. `body === null` — запрос пока не нужен (например,
 * роутер ещё не прочитал адрес). Тело сравнивается по JSON, а не по ссылке.
 * `guard` должен быть стабильной функцией (объявленной вне компонента).
 */
export function useRemote<T>(path: string, body: Record<string, unknown> | null, guard: (d: unknown) => d is T) {
  const [state, setState] = useState<Remote<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const key = body === null ? null : JSON.stringify(body);

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    setState({ status: 'loading' });
    void postApi(path, JSON.parse(key) as Record<string, unknown>, guard, controller.signal).then((result) => {
      // Ответ на устаревший запрос (сменился адрес или нажали «Повторить») не нужен
      if (!controller.signal.aborted) setState(result);
    });
    return () => controller.abort();
  }, [path, key, guard, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  /** Заменить данные без запроса (после успешного изменения) */
  const update = useCallback((data: T) => setState({ status: 'ok', data }), []);

  return { state, retry, update };
}
