import type { NextApiRequest, NextApiResponse } from 'next';

import { clearSessionCookie, deleteSession, isAllowedOrigin, SESSION_COOKIE } from '@/lib/admin-session';
import { getDb } from '@/lib/db';

/** POST /api/admin/logout → удаляет сессию этого браузера и cookie. Выйти везде — /admin_logout в боте. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isAllowedOrigin(req.headers.origin, process.env.WEBAPP_URL, req.headers.host)) {
    return res.status(403).json({ error: 'Bad origin' });
  }
  res.setHeader('Set-Cookie', clearSessionCookie());
  res.setHeader('Cache-Control', 'no-store');

  const token = req.cookies?.[SESSION_COOKIE];
  const db = getDb();
  if (token && db) {
    try {
      await deleteSession(db, token);
    } catch (e) {
      // Cookie уже удалена: в этом браузере сессией больше не воспользоваться
      console.error('Failed to delete admin session', e);
    }
  }
  return res.status(200).json({ ok: true });
}
