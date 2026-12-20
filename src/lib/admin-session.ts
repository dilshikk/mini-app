import { createHash, randomBytes } from 'crypto';

import type { TgUser } from '@/lib/auth';
import type { Db } from '@/lib/db';
import { num } from '@/lib/sql-values';

/**
 * Вход в админку из обычного браузера (задача #55).
 * Бот по /admin выдаёт одноразовую ссылку → /api/admin/login обменивает её на cookie admin_session.
 * В базе хранятся только SHA-256 хэши токенов: утечка базы не даёт войти.
 */

export const SESSION_COOKIE = 'admin_session';
export const LOGIN_TOKEN_TTL_MIN = 10;
export const SESSION_TTL_DAYS = 30;
export const SESSION_MAX_AGE_SEC = SESSION_TTL_DAYS * 24 * 60 * 60;
export const LINK_COOLDOWN_SEC = 60;

/** 32 случайных байта в base64url — ровно 43 символа */
export const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
export const newToken = (): string => randomBytes(32).toString('base64url');
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

// ---------- Ссылка для входа ----------

/**
 * Новая одноразовая ссылка для админа. null — прошлая выдана меньше минуты назад.
 * Заодно удаляет давно истёкшие токены, чтобы таблица не росла.
 */
export async function createLoginToken(db: Db, telegramId: number, token: string = newToken()): Promise<string | null> {
  const [, inserted] = await db.transaction([
    { query: `DELETE FROM admin_login_tokens WHERE expires_at < now() - interval '1 day'` },
    {
      query: `INSERT INTO admin_login_tokens (token_hash, telegram_id, expires_at)
SELECT $1::text, $2::bigint, now() + interval '${LOGIN_TOKEN_TTL_MIN} minutes'
WHERE NOT EXISTS (
  SELECT 1 FROM admin_login_tokens
  WHERE telegram_id = $2::bigint AND created_at > now() - interval '${LINK_COOLDOWN_SEC} seconds'
)
RETURNING telegram_id`,
      params: [hashToken(token), telegramId],
    },
  ]);
  return inserted && inserted.length > 0 ? token : null;
}

export type LoginExchange = { telegramId: number; sessionToken: string };

/**
 * Токен из ссылки → новая сессия. Одним запросом: токен гасится (used_at) и сессия создаётся атомарно,
 * поэтому повторный или одновременный переход по той же ссылке второй сессии не даёт.
 * null — токена нет, он истёк или уже использован.
 */
export async function exchangeLoginToken(
  db: Db,
  loginToken: string,
  userAgent: string,
  sessionToken: string = newToken(),
): Promise<LoginExchange | null> {
  const [row] = await db.query(
    `WITH used AS (
  UPDATE admin_login_tokens SET used_at = now()
  WHERE token_hash = $1::text AND used_at IS NULL AND expires_at > now()
  RETURNING telegram_id
)
INSERT INTO admin_sessions (id_hash, telegram_id, expires_at, user_agent)
SELECT $2::text, telegram_id, now() + interval '${SESSION_TTL_DAYS} days', $3::text FROM used
RETURNING telegram_id`,
    [hashToken(loginToken), hashToken(sessionToken), userAgent.slice(0, 512) || null],
  );
  return row ? { telegramId: num(row.telegram_id), sessionToken } : null;
}

// ---------- Сессия ----------

/**
 * Telegram ID по cookie-сессии или null (нет, истекла, мусор в cookie).
 * last_seen_at обновляется не чаще раза в 5 минут, чтобы не писать в базу на каждый запрос.
 */
export async function sessionAdminId(db: Db, sessionToken: string): Promise<number | null> {
  if (!TOKEN_RE.test(sessionToken)) return null;
  const [row] = await db.query(
    `WITH s AS (
  SELECT telegram_id FROM admin_sessions WHERE id_hash = $1::text AND expires_at > now()
), touch AS (
  UPDATE admin_sessions SET last_seen_at = now()
  WHERE id_hash = $1::text AND expires_at > now() AND last_seen_at < now() - interval '5 minutes'
)
SELECT telegram_id FROM s`,
    [hashToken(sessionToken)],
  );
  return row ? num(row.telegram_id) : null;
}

export async function deleteSession(db: Db, sessionToken: string): Promise<void> {
  if (!TOKEN_RE.test(sessionToken)) return;
  await db.query('DELETE FROM admin_sessions WHERE id_hash = $1::text', [hashToken(sessionToken)]);
}

/** Выйти на всех устройствах (/admin_logout в боте). Возвращает число закрытых сессий. */
export async function deleteAllSessions(db: Db, telegramId: number): Promise<number> {
  const rows = await db.query('DELETE FROM admin_sessions WHERE telegram_id = $1::bigint RETURNING id_hash', [telegramId]);
  return rows.length;
}

// ---------- Cookie и CSRF ----------

const COOKIE_ATTRS = 'Path=/; HttpOnly; Secure; SameSite=Lax';
export const sessionCookie = (token: string) => `${SESSION_COOKIE}=${token}; Max-Age=${SESSION_MAX_AGE_SEC}; ${COOKIE_ATTRS}`;
export const clearSessionCookie = () => `${SESSION_COOKIE}=; Max-Age=0; ${COOKIE_ATTRS}`;

/**
 * Защита от CSRF: cookie браузер прикладывает сам, поэтому запрос принимается только со страниц сайта.
 * Сайт — origin из WEBAPP_URL; без него — https://<host>. В разработке разрешён и http://<host> (localhost).
 */
export function isAllowedOrigin(
  origin: string | undefined,
  webAppUrl: string | undefined,
  host: string | undefined,
  dev: boolean = process.env.NODE_ENV !== 'production',
): boolean {
  if (!origin) return false;
  const allowed = new Set<string>();
  if (webAppUrl) {
    try {
      allowed.add(new URL(webAppUrl).origin);
    } catch {
      // неверный WEBAPP_URL — ниже проверка по host
    }
  }
  if (host && (allowed.size === 0 || dev)) {
    allowed.add(`https://${host}`);
    if (dev) allowed.add(`http://${host}`);
  }
  return allowed.has(origin);
}

// ---------- Проверка доступа ----------

export type AdminAuthInput = {
  /** Пользователь из подписанного initData (внутри Telegram) */
  initUser: TgUser | null;
  /** cookie admin_session (обычный браузер) */
  sessionToken: string | undefined;
  origin: string | undefined;
  host: string | undefined;
  webAppUrl: string | undefined;
  dev?: boolean;
};

/**
 * Каждый отказ — отдельный вариант union: TypeScript сужает тип только по литералу,
 * поэтому после проверок `kind` у варианта 'ok' доступен `user`.
 */
export type AdminAuth =
  | { kind: 'ok'; user: TgUser; via: 'telegram' | 'session' }
  | { kind: 'unauthorized' }
  | { kind: 'forbidden' }
  | { kind: 'bad-origin' };

/** initData (как раньше) или cookie-сессия. ADMIN_IDS проверяется на каждом запросе. */
export async function authorizeAdmin(
  input: AdminAuthInput,
  db: Db | null,
  isAdmin: (telegramId: number) => boolean,
): Promise<AdminAuth> {
  if (input.initUser) {
    return isAdmin(input.initUser.id) ? { kind: 'ok', user: input.initUser, via: 'telegram' } : { kind: 'forbidden' };
  }
  if (!input.sessionToken || !db) return { kind: 'unauthorized' };
  if (!isAllowedOrigin(input.origin, input.webAppUrl, input.host, input.dev)) return { kind: 'bad-origin' };
  const id = await sessionAdminId(db, input.sessionToken);
  if (id === null) return { kind: 'unauthorized' };
  // Удалённый из ADMIN_IDS теряет доступ сразу, не дожидаясь конца сессии
  return isAdmin(id) ? { kind: 'ok', user: { id }, via: 'session' } : { kind: 'forbidden' };
}

// ---------- Уведомление о входе ----------

/** «Chrome, Windows» — чтобы админ узнал чужой вход. */
export function describeUserAgent(ua: string): string {
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /YaBrowser\//.test(ua)
        ? 'Яндекс Браузер'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Chrome\//.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'браузер';
  // iPhone и Android проверяются раньше macOS и Linux: их строки содержат и те слова
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad/.test(ua)
        ? 'iOS'
        : /Mac OS X/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : '';
  return os ? `${browser}, ${os}` : browser;
}

const TASHKENT_TIME = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Asia/Tashkent',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Сообщение админу в бот после входа (без parse_mode — экранировать нечего). */
export const loginNoticeText = (userAgent: string, at: Date): string =>
  `🔐 Выполнен вход в админку: ${describeUserAgent(userAgent)}, ${TASHKENT_TIME.format(at)}.\n\nЕсли это были не вы — отправьте /admin_logout, чтобы выйти на всех устройствах.`;
