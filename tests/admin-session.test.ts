import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  authorizeAdmin,
  clearSessionCookie,
  createLoginToken,
  describeUserAgent,
  exchangeLoginToken,
  hashToken,
  isAllowedOrigin,
  newToken,
  sessionAdminId,
  sessionCookie,
  TOKEN_RE,
} from '@/lib/admin-session';
import { adminLoginUrl, handleEvent, parseUpdate } from '@/lib/bot-flow';
import type { Db, Row, SqlParam, SqlQuery } from '@/lib/db';

/** База: query отвечает строками по очереди, transaction — результатами по очереди. */
function fakeDb(rows: Row[][] = [], results: Row[][][] = []) {
  const queries: Array<{ query: string; params: SqlParam[] }> = [];
  const transactions: SqlQuery[][] = [];
  const db: Db = {
    async query<T extends Row = Row>(query: string, params: SqlParam[] = []): Promise<T[]> {
      queries.push({ query, params });
      return (rows.shift() ?? []) as T[];
    },
    async transaction(qs: SqlQuery[]) {
      transactions.push(qs);
      return results.shift() ?? qs.map(() => []);
    },
  };
  return Object.assign(db, { queries, transactions });
}

const SITE = 'https://shop.example.uz';
const HOST = 'shop.example.uz';
const VALID = 'A'.repeat(43);
const isAdmin = (ids: number[]) => (id: number) => ids.includes(id);
const input = (extra: Partial<Parameters<typeof authorizeAdmin>[0]> = {}) => ({
  initUser: null,
  sessionToken: VALID,
  origin: SITE,
  host: HOST,
  webAppUrl: SITE,
  dev: false,
  ...extra,
});

describe('токены', () => {
  it('32 случайных байта в base64url, каждый раз новый', () => {
    const a = newToken();
    const b = newToken();
    assert.match(a, TOKEN_RE);
    assert.notEqual(a, b);
  });

  it('в базу уходит только SHA-256 хэш', () => {
    assert.match(hashToken(VALID), /^[0-9a-f]{64}$/);
    assert.notEqual(hashToken(VALID), VALID);
  });
});

describe('createLoginToken', () => {
  it('хранит хэш, а сам токен отдаёт боту', async () => {
    const db = fakeDb([], [[[], [{ telegram_id: '7' }]]]);
    assert.equal(await createLoginToken(db, 7, VALID), VALID);
    const insert = db.transactions[0][1];
    assert.deepEqual(insert.params, [hashToken(VALID), 7]);
    assert.doesNotMatch(JSON.stringify(db.transactions), new RegExp(VALID));
    assert.match(insert.query, /interval '10 minutes'/);
  });

  it('не чаще раза в минуту: вставка не прошла — null', async () => {
    const db = fakeDb([], [[[], []]]);
    assert.equal(await createLoginToken(db, 7, VALID), null);
    assert.match(db.transactions[0][1].query, /NOT EXISTS[\s\S]*interval '60 seconds'/);
  });
});

describe('exchangeLoginToken', () => {
  it('токен гасится и сессия создаётся одним запросом', async () => {
    const db = fakeDb([[{ telegram_id: '7' }]]);
    const session = 'B'.repeat(43);
    assert.deepEqual(await exchangeLoginToken(db, VALID, 'Mozilla', session), { telegramId: 7, sessionToken: session });
    assert.equal(db.queries.length, 1);
    const { query, params } = db.queries[0];
    assert.match(query, /used_at IS NULL AND expires_at > now\(\)/);
    assert.match(query, /INSERT INTO admin_sessions/);
    assert.deepEqual(params, [hashToken(VALID), hashToken(session), 'Mozilla']);
  });

  it('просроченный или уже использованный токен — сессии нет', async () => {
    const db = fakeDb([[]]);
    assert.equal(await exchangeLoginToken(db, VALID, ''), null);
    assert.equal(db.queries[0].params[2], null);
  });
});

describe('sessionAdminId', () => {
  it('мусор в cookie в базу не идёт', async () => {
    const db = fakeDb();
    assert.equal(await sessionAdminId(db, "x' OR 1=1"), null);
    assert.equal(db.queries.length, 0);
  });

  it('находит действующую сессию по хэшу', async () => {
    const db = fakeDb([[{ telegram_id: '7' }]]);
    assert.equal(await sessionAdminId(db, VALID), 7);
    assert.deepEqual(db.queries[0].params, [hashToken(VALID)]);
    assert.match(db.queries[0].query, /expires_at > now\(\)/);
  });
});

describe('isAllowedOrigin (CSRF)', () => {
  it('свой сайт — да, чужой или без Origin — нет', () => {
    assert.equal(isAllowedOrigin(SITE, SITE, HOST, false), true);
    assert.equal(isAllowedOrigin('https://evil.example', SITE, HOST, false), false);
    assert.equal(isAllowedOrigin(undefined, SITE, HOST, false), false);
    assert.equal(isAllowedOrigin(`http://${HOST}`, SITE, HOST, false), false);
  });

  it('без WEBAPP_URL — https того же хоста; в разработке и http', () => {
    assert.equal(isAllowedOrigin(SITE, undefined, HOST, false), true);
    assert.equal(isAllowedOrigin('http://localhost:3000', SITE, 'localhost:3000', true), true);
    assert.equal(isAllowedOrigin('http://localhost:3000', SITE, 'localhost:3000', false), false);
  });
});

describe('authorizeAdmin', () => {
  it('initData внутри Telegram — как раньше, cookie и Origin не нужны', async () => {
    const db = fakeDb();
    const ok = await authorizeAdmin(input({ initUser: { id: 7 }, sessionToken: undefined, origin: undefined }), db, isAdmin([7]));
    assert.deepEqual(ok, { kind: 'ok', user: { id: 7 }, via: 'telegram' });
    const no = await authorizeAdmin(input({ initUser: { id: 8 } }), db, isAdmin([7]));
    assert.equal(no.kind, 'forbidden');
    assert.equal(db.queries.length, 0);
  });

  it('cookie-сессия админа — доступ', async () => {
    const auth = await authorizeAdmin(input(), fakeDb([[{ telegram_id: '7' }]]), isAdmin([7]));
    assert.deepEqual(auth, { kind: 'ok', user: { id: 7 }, via: 'session' });
  });

  it('удалённый из ADMIN_IDS теряет доступ сразу, даже с живой сессией', async () => {
    const auth = await authorizeAdmin(input(), fakeDb([[{ telegram_id: '7' }]]), isAdmin([]));
    assert.equal(auth.kind, 'forbidden');
  });

  it('чужой Origin — отказ до обращения к базе', async () => {
    const db = fakeDb([[{ telegram_id: '7' }]]);
    const auth = await authorizeAdmin(input({ origin: 'https://evil.example' }), db, isAdmin([7]));
    assert.equal(auth.kind, 'bad-origin');
    assert.equal(db.queries.length, 0);
  });

  it('нет cookie, сессия истекла или удалена (выход) — 401', async () => {
    assert.equal((await authorizeAdmin(input({ sessionToken: undefined }), fakeDb(), isAdmin([7]))).kind, 'unauthorized');
    assert.equal((await authorizeAdmin(input(), fakeDb([[]]), isAdmin([7]))).kind, 'unauthorized');
    assert.equal((await authorizeAdmin(input(), null, isAdmin([7]))).kind, 'unauthorized');
  });
});

describe('cookie', () => {
  it('HttpOnly, Secure, SameSite=Lax, 30 дней', () => {
    const c = sessionCookie(VALID);
    for (const part of ['admin_session=', 'HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', `Max-Age=${30 * 86400}`]) {
      assert.ok(c.includes(part), part);
    }
    assert.match(clearSessionCookie(), /Max-Age=0/);
  });
});

describe('describeUserAgent', () => {
  it('браузер и система', () => {
    const chromeWin = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
    const safariMac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
    const edge = `${chromeWin} Edg/120.0`;
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    assert.equal(describeUserAgent(chromeWin), 'Chrome, Windows');
    assert.equal(describeUserAgent(safariMac), 'Safari, macOS');
    assert.equal(describeUserAgent(edge), 'Edge, Windows');
    assert.equal(describeUserAgent(iphone), 'Safari, iOS');
    assert.equal(describeUserAgent(''), 'браузер');
  });
});

// ---------- Бот: /admin и /admin_logout ----------

const FROM = { id: 7, is_bot: false, first_name: 'Менеджер' };
const message = (text: string) => ({ update_id: 1, message: { message_id: 1, from: FROM, chat: { id: 7, type: 'private' }, text } });
const userRow: Row = { lang: 'ru', lang_chosen_at: '2026-11-27T10:00:00Z', phone: '+998901234567' };

async function runBot(text: string, rows: Row[][], admins: number[], token: string | null = VALID) {
  const event = parseUpdate(message(text));
  assert.ok(event);
  const db = fakeDb(rows);
  const calls: Array<{ method: string; body: Record<string, unknown> }> = [];
  await handleEvent(event, {
    db,
    api: async (method, body) => {
      calls.push({ method, body });
      return true;
    },
    webAppUrl: SITE,
    isAdmin: isAdmin(admins),
    newLoginToken: async () => token,
  });
  return { db, calls };
}

describe('бот: /admin', () => {
  it('разбор команд', () => {
    assert.equal(parseUpdate(message('/admin'))?.kind, 'admin-link');
    assert.equal(parseUpdate(message('/admin@UNICOM_MARKET_bot'))?.kind, 'admin-link');
    assert.equal(parseUpdate(message('/admin_logout'))?.kind, 'admin-logout');
  });

  it('админу — кнопка-ссылка для браузера (url, не web_app)', async () => {
    const { calls } = await runBot('/admin', [[userRow]], [7]);
    assert.equal(calls.length, 1);
    assert.match(String(calls[0].body.text), /10 минут/);
    const markup = calls[0].body.reply_markup as { inline_keyboard: Array<Array<{ url?: string; web_app?: unknown }>> };
    const button = markup.inline_keyboard[0][0];
    assert.equal(button.url, adminLoginUrl(SITE, VALID));
    assert.equal(button.url, `${SITE}/admin/login?token=${VALID}`);
    assert.equal(button.web_app, undefined);
  });

  it('не админу — «Команда недоступна», токен не создаётся', async () => {
    let created = false;
    const event = parseUpdate(message('/admin'));
    assert.ok(event);
    const calls: Array<Record<string, unknown>> = [];
    await handleEvent(event, {
      db: fakeDb([[userRow]]),
      api: async (_m, body) => {
        calls.push(body);
        return true;
      },
      webAppUrl: SITE,
      isAdmin: () => false,
      newLoginToken: async () => {
        created = true;
        return VALID;
      },
    });
    assert.equal(created, false);
    assert.equal(calls[0].text, 'Команда недоступна.');
    assert.equal(calls[0].reply_markup, undefined);
  });

  it('чаще раза в минуту — просьба подождать, без ссылки', async () => {
    const { calls } = await runBot('/admin', [[userRow]], [7], null);
    assert.match(String(calls[0].body.text), /минуты назад/);
    assert.equal(calls[0].body.reply_markup, undefined);
  });

  it('/admin_logout закрывает все сессии админа', async () => {
    const { db, calls } = await runBot('/admin_logout', [[{ id_hash: 'a' }, { id_hash: 'b' }]], [7]);
    assert.match(db.queries[0].query, /DELETE FROM admin_sessions WHERE telegram_id = \$1::bigint/);
    assert.deepEqual(db.queries[0].params, [7]);
    assert.match(String(calls[0].body.text), /закрыто сессий: 2/);
  });

  it('/admin_logout не админу без сессий — «Команда недоступна»', async () => {
    const { calls } = await runBot('/admin_logout', [[]], []);
    assert.equal(calls[0].body.text, 'Команда недоступна.');
  });
});
