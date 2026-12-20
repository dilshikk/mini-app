import type { NextApiRequest, NextApiResponse } from 'next';

import { isAdminId } from '@/lib/admins';
import { authorizeAdmin, SESSION_COOKIE } from '@/lib/admin-session';
import { verifyInitData, type TgUser } from '@/lib/auth';
import { getDb, type Db } from '@/lib/db';

export const bodyOf = (req: NextApiRequest): Record<string, unknown> =>
  req.body && typeof req.body === 'object' ? req.body : {};

/**
 * Покупатель из подписанного initData в теле запроса. Только так API личного
 * кабинета узнаёт, чьи данные отдавать: id от клиента не принимается.
 */
export function userFromRequest(req: NextApiRequest): TgUser | null {
  const token = process.env.BOT_TOKEN;
  const body = bodyOf(req);
  const initData = typeof body.initData === 'string' ? body.initData.slice(0, 4096) : '';
  if (!token || !initData) return null;
  return verifyInitData(initData, token);
}

const authInput = (req: NextApiRequest, initUser: TgUser | null) => ({
  initUser,
  sessionToken: req.cookies?.[SESSION_COOKIE],
  origin: req.headers?.origin,
  host: req.headers?.host,
  webAppUrl: process.env.WEBAPP_URL,
});

/** Админ по cookie admin_session (вход из браузера, #55) или null. */
export async function sessionAdminUser(req: NextApiRequest, db: Db): Promise<TgUser | null> {
  const auth = await authorizeAdmin(authInput(req, null), db, (id) => isAdminId(id));
  return auth.kind === 'ok' ? auth.user : null;
}

export type AdminContext = { user: TgUser; db: Db; body: Record<string, unknown> };

/**
 * Проверка для API админки: разрешённый метод (по умолчанию только POST), затем
 * подписанный initData (внутри Telegram) или cookie admin_session (обычный браузер, #55)
 * и Telegram ID из ADMIN_IDS. Для cookie дополнительно проверяется Origin (защита от CSRF).
 * При ошибке сама отправляет ответ (405/401/403/503) и возвращает null.
 */
export async function adminContext(
  req: NextApiRequest,
  res: NextApiResponse,
  methods: readonly string[] = ['POST'],
): Promise<AdminContext | null> {
  if (!req.method || !methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    res.status(405).json({ error: 'Method not allowed' });
    return null;
  }
  const db = getDb();
  let auth;
  try {
    auth = await authorizeAdmin(authInput(req, userFromRequest(req)), db, (id) => isAdminId(id));
  } catch (e) {
    console.error('Failed to check admin session', e);
    res.status(503).json({ error: 'Database is unavailable' });
    return null;
  }
  if (auth.kind === 'unauthorized') {
    res.status(401).json({ error: 'Open the shop in Telegram or sign in via the bot' });
    return null;
  }
  if (auth.kind === 'bad-origin') {
    res.status(403).json({ error: 'Bad origin' });
    return null;
  }
  if (auth.kind === 'forbidden') {
    res.status(403).json({ error: 'Forbidden' });
    return null;
  }
  if (!db) {
    res.status(503).json({ error: 'Database is not configured' });
    return null;
  }
  return { user: auth.user, db, body: bodyOf(req) };
}
