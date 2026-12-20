import { timingSafeEqual } from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';

import { isAdminId } from '@/lib/admins';
import { callBot } from '@/lib/bot';
import { handleEvent, parseUpdate } from '@/lib/bot-flow';
import { getDb } from '@/lib/db';

function sameSecret(received: string, expected: string): boolean {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(new Uint8Array(a), new Uint8Array(b));
}

/**
 * Вебхук бота. Telegram присылает сюда сообщения (регистрация: npm run bot:setup).
 * Запрос принимается только с секретом WEBHOOK_SECRET.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { WEBHOOK_SECRET, BOT_TOKEN, WEBAPP_URL } = process.env;
  if (!WEBHOOK_SECRET || !BOT_TOKEN || !WEBAPP_URL) {
    return res.status(503).json({ error: 'Bot is not configured' });
  }

  const header = req.headers['x-telegram-bot-api-secret-token'];
  if (typeof header !== 'string' || !sameSecret(header, WEBHOOK_SECRET)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const event = parseUpdate(req.body);
  if (event) {
    try {
      await handleEvent(event, {
        // База нужна только для входа в админку; меню работает и без неё
        db: getDb(),
        api: (method, body) => callBot(BOT_TOKEN, method, body),
        webAppUrl: WEBAPP_URL.replace(/\/+$/, ''),
        isAdmin: (id) => isAdminId(id),
      });
    } catch (e) {
      console.error('Bot update failed', e);
    }
  }
  // Всегда 200: иначе Telegram будет повторять тот же апдейт
  return res.status(200).json({ ok: true });
}
