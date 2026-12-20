import crypto from 'crypto';

export interface TgUser {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  language_code?: string;
}

/** Проверка подписи initData по алгоритму Telegram. Возвращает пользователя или null. */
export function verifyInitData(raw: string, botToken: string, maxAgeSec = 60 * 60 * 24): TgUser | null {
  const params = new URLSearchParams(raw);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const checkString = Array.from(params.entries())
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');

  const secret = new Uint8Array(crypto.createHmac('sha256', 'WebAppData').update(botToken).digest());
  const calc = crypto.createHmac('sha256', secret).update(checkString).digest('hex');

  const a = Buffer.from(calc);
  const b = Buffer.from(hash);
  if (a.length !== b.length || !crypto.timingSafeEqual(new Uint8Array(a), new Uint8Array(b))) return null;

  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;

  try {
    const user = JSON.parse(params.get('user') || 'null');
    return user && typeof user.id === 'number' ? (user as TgUser) : null;
  } catch {
    return null;
  }
}
