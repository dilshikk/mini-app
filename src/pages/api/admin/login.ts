import type { NextApiRequest, NextApiResponse } from 'next';

import { isAdminId } from '@/lib/admins';
import { deleteSession, exchangeLoginToken, isAllowedOrigin, loginNoticeText, sessionCookie, TOKEN_RE } from '@/lib/admin-session';
import { bodyOf } from '@/lib/api-user';
import { callBot } from '@/lib/bot';
import { getDb } from '@/lib/db';

/**
 * POST /api/admin/login { token } → cookie admin_session (задача #55).
 * Токен — из ссылки, которую бот присылает по /admin: 10 минут, один раз.
 * 410 — ссылка устарела или уже использована, 403 — не админ или чужой Origin.
 * Обмен идёт POST-запросом со страницы /admin/login, поэтому превью ссылок и сканеры токен не тратят.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedOrigin(req.headers.origin, process.env.WEBAPP_URL, req.headers.host)) {
    return res.status(403).json({ error: 'Bad origin' });
  }
  const db = getDb();
  if (!db) return res.status(503).json({ error: 'Database is not configured' });

  const raw = bodyOf(req).token;
  const token = typeof raw === 'string' ? raw.trim() : '';
  if (!TOKEN_RE.test(token)) return res.status(400).json({ error: 'Invalid link' });

  const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
  try {
    const result = await exchangeLoginToken(db, token, userAgent);
    if (!result) return res.status(410).json({ error: 'Link expired or already used' });
    // Ссылку выдали админу, но его могли успеть убрать из ADMIN_IDS
    if (!isAdminId(result.telegramId)) {
      await deleteSession(db, result.sessionToken);
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.setHeader('Set-Cookie', sessionCookie(result.sessionToken));

    // Админ сразу видит вход — в том числе чужой. Сбой Telegram вход не отменяет
    const botToken = process.env.BOT_TOKEN;
    if (botToken) {
      await callBot(botToken, 'sendMessage', { chat_id: result.telegramId, text: loginNoticeText(userAgent, new Date()) });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('Admin login failed', e);
    return res.status(503).json({ error: 'Failed to sign in' });
  }
}
