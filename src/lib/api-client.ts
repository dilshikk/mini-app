import { getWebApp } from '@/lib/telegram';

/** Чем закончился запрос к API с initData (по HTTP-статусу ответа). */
export type ApiFailure = 'no-user' | 'forbidden' | 'not-found' | 'conflict' | 'rate-limited' | 'error';
/** body — тело неудачного ответа (если это JSON): например, причина 409 */
export type ApiResult<T> = { status: 'ok'; data: T } | { status: ApiFailure; body?: unknown };

const FAILURES: Record<number, ApiFailure> = {
  401: 'no-user',
  403: 'forbidden',
  404: 'not-found',
  409: 'conflict',
  429: 'rate-limited',
};

/** HTTP-статус неудачного ответа → ApiFailure */
export const failureOf = (status: number): ApiFailure => FAILURES[status] ?? 'error';

/** Тело запроса с подписанным initData Telegram, если приложение открыто в Telegram. */
export function withInitData(body: Record<string, unknown>): Record<string, unknown> {
  const initData = getWebApp()?.initData;
  return initData ? { ...body, initData } : body;
}

/**
 * POST к API. В Telegram — с подписанным initData; в обычном браузере админка
 * авторизуется cookie admin_session (вход по ссылке от бота, #55). 401 — 'no-user'.
 */
export async function postApi<T>(
  path: string,
  body: Record<string, unknown>,
  guard: (d: unknown) => d is T,
  signal?: AbortSignal,
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(withInitData(body)),
      signal,
    });
    const data: unknown = await res.json().catch(() => null);
    if (res.ok) return guard(data) ? { status: 'ok', data } : { status: 'error' };
    return { status: failureOf(res.status), body: data };
  } catch {
    return { status: 'error' };
  }
}
