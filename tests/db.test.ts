import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  createDb,
  createHttpDb,
  createTcpDb,
  DbError,
  driverFor,
  sqlEndpoint,
  toDbError,
  type Connect,
  type Row,
  type SqlRunner,
} from '@/lib/db';

const URL_ = 'postgresql://user:pass@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require';
const LOCAL = 'postgresql://user:password@127.0.0.1/my_base';

type Call = { url: string; init: RequestInit };

function fakeFetch(status: number, body: unknown, calls: Call[] = []): typeof fetch {
  return (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  }) as typeof fetch;
}

describe('driverFor', () => {
  it('Neon — по HTTP', () => {
    assert.equal(driverFor(URL_), 'neon-http');
  });

  it('локальная и любая другая база — по TCP', () => {
    assert.equal(driverFor(LOCAL), 'postgres-tcp');
    assert.equal(driverFor('postgres://u:p@localhost:5432/db'), 'postgres-tcp');
    assert.equal(driverFor('postgresql://u:p@db.example.com/db'), 'postgres-tcp');
    // Похожее имя — не Neon
    assert.equal(driverFor('postgresql://u:p@fakeneon.tech/db'), 'postgres-tcp');
  });

  it('отклоняет неверную строку подключения', () => {
    assert.throws(() => driverFor('not a url'), DbError);
    assert.throws(() => driverFor('https://example.com'), DbError);
  });
});

describe('sqlEndpoint', () => {
  it('заменяет имя эндпоинта на api.', () => {
    assert.equal(sqlEndpoint(URL_), 'https://api.us-east-2.aws.neon.tech/sql');
  });

  it('отклоняет неверную строку подключения', () => {
    assert.throws(() => sqlEndpoint('not a url'), DbError);
  });
});

describe('createDb', () => {
  it('для Neon ходит по HTTP, для локальной базы fetch не вызывает', async () => {
    const calls: Call[] = [];
    await createDb(URL_, fakeFetch(200, { rows: [] }, calls)).query('SELECT 1');
    assert.equal(calls.length, 1);

    const local = createDb(LOCAL, fakeFetch(200, { rows: [] }, calls));
    assert.equal(calls.length, 1);
    assert.equal(typeof local.transaction, 'function');
  });
});

describe('createHttpDb', () => {
  it('отправляет запрос со строкой подключения и параметрами-строками', async () => {
    const calls: Call[] = [];
    const db = createHttpDb(URL_, fakeFetch(200, { rows: [{ code: 'ABC234' }] }, calls));

    const rows = await db.query('SELECT code FROM orders WHERE id = $1 AND x = $2', [7, null]);

    assert.deepEqual(rows, [{ code: 'ABC234' }]);
    assert.equal(calls[0].url, 'https://api.us-east-2.aws.neon.tech/sql');
    assert.equal((calls[0].init.headers as Record<string, string>)['Neon-Connection-String'], URL_);
    assert.deepEqual(JSON.parse(String(calls[0].init.body)), {
      query: 'SELECT code FROM orders WHERE id = $1 AND x = $2',
      params: ['7', null],
    });
  });

  it('транзакция отправляет все запросы одним пакетом', async () => {
    const calls: Call[] = [];
    const db = createHttpDb(URL_, fakeFetch(200, { results: [{ rows: [] }, { rows: [{ n: 1 }] }] }, calls));

    const results = await db.transaction([{ query: 'A' }, { query: 'B', params: [undefined] }]);

    assert.equal(calls.length, 1);
    assert.deepEqual(JSON.parse(String(calls[0].init.body)), {
      queries: [
        { query: 'A', params: [] },
        { query: 'B', params: [null] },
      ],
    });
    assert.deepEqual(results, [[], [{ n: 1 }]]);
  });

  it('передаёт код ошибки Postgres', async () => {
    const db = createHttpDb(URL_, fakeFetch(400, { message: 'duplicate key', code: '23505' }));
    await assert.rejects(db.query('INSERT ...'), (e: unknown) => {
      assert.ok(e instanceof DbError);
      assert.equal(e.code, '23505');
      assert.equal(e.status, 400);
      assert.equal(e.message, 'duplicate key');
      return true;
    });
  });

  it('понятная ошибка при не-JSON ответе и недоступной базе', async () => {
    await assert.rejects(createHttpDb(URL_, fakeFetch(502, 'Bad gateway')).query('SELECT 1'), /HTTP 502/);
    const offline = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;
    await assert.rejects(createHttpDb(URL_, offline).query('SELECT 1'), /unreachable/);
  });

  it('отклоняет неожиданный ответ', async () => {
    await assert.rejects(createHttpDb(URL_, fakeFetch(200, { nope: true })).query('SELECT 1'), DbError);
    await assert.rejects(
      createHttpDb(URL_, fakeFetch(200, { results: null })).transaction([{ query: 'A' }]),
      DbError,
    );
  });
});

// ---------- TCP: драйвер подменяется, настоящая база не нужна ----------

type Sent = { query: string; params: (string | null)[]; inTx: boolean };

function postgresError(message: string, code: string) {
  return Object.assign(new Error(message), { name: 'PostgresError', code });
}

/** Поддельный драйвер: отвечает fn, записывает запросы и итог транзакций (commit/rollback). */
function fakeDriver(fn: (query: string) => Row[] | Error = () => []) {
  const sent: Sent[] = [];
  const outcomes: ('commit' | 'rollback')[] = [];
  let connects = 0;

  const runner = (inTx: boolean): SqlRunner => ({
    async unsafe(query, params) {
      sent.push({ query, params, inTx });
      const result = fn(query);
      if (result instanceof Error) throw result;
      return result;
    },
  });

  const connect: Connect = async () => {
    connects++;
    return {
      ...runner(false),
      async begin(cb) {
        try {
          const result = await cb(runner(true));
          outcomes.push('commit');
          return result;
        } catch (e) {
          outcomes.push('rollback');
          throw e;
        }
      },
    };
  };

  return { connect, sent, outcomes, connects: () => connects };
}

describe('createTcpDb', () => {
  it('передаёт параметры строками, как Neon', async () => {
    const driver = fakeDriver(() => [{ code: 'ABC234' }]);
    const db = createTcpDb(LOCAL, driver.connect);

    const rows = await db.query('SELECT code FROM orders WHERE id = $1 AND x = $2 AND y = $3', [7, null, undefined]);

    assert.deepEqual(rows, [{ code: 'ABC234' }]);
    assert.deepEqual(driver.sent, [
      { query: 'SELECT code FROM orders WHERE id = $1 AND x = $2 AND y = $3', params: ['7', null, null], inTx: false },
    ]);
  });

  it('подключается один раз на все запросы', async () => {
    const driver = fakeDriver();
    const db = createTcpDb(LOCAL, driver.connect);
    await Promise.all([db.query('A'), db.query('B'), db.transaction([{ query: 'C' }])]);
    assert.equal(driver.connects(), 1);
  });

  it('транзакция выполняет запросы по порядку на одном соединении и возвращает строки каждого', async () => {
    const driver = fakeDriver((q) => (q === 'B' ? [{ n: 1 }] : []));
    const db = createTcpDb(LOCAL, driver.connect);

    const results = await db.transaction([{ query: 'A' }, { query: 'B', params: [true] }]);

    assert.deepEqual(results, [[], [{ n: 1 }]]);
    assert.deepEqual(
      driver.sent.map((s) => [s.query, s.params, s.inTx]),
      [
        ['A', [], true],
        ['B', ['true'], true],
      ],
    );
    assert.deepEqual(driver.outcomes, ['commit']);
  });

  it('ошибка в транзакции откатывает её и сохраняет SQLSTATE (защита остатков работает)', async () => {
    const driver = fakeDriver((q) =>
      q === 'STOCK' ? postgresError('violates check constraint "product_overrides_stock_check"', '23514') : [],
    );
    const db = createTcpDb(LOCAL, driver.connect);

    await assert.rejects(db.transaction([{ query: 'ORDER' }, { query: 'STOCK' }, { query: 'NEVER' }]), (e: unknown) => {
      assert.ok(e instanceof DbError);
      assert.equal(e.code, '23514');
      assert.match(e.message, /product_overrides_stock_check/);
      return true;
    });
    assert.deepEqual(driver.outcomes, ['rollback']);
    assert.ok(!driver.sent.some((s) => s.query === 'NEVER'));
  });

  it('пустая транзакция не подключается к базе', async () => {
    const driver = fakeDriver();
    assert.deepEqual(await createTcpDb(LOCAL, driver.connect).transaction([]), []);
    assert.equal(driver.connects(), 0);
  });

  it('недоступная база — понятная ошибка, следующий запрос подключается заново', async () => {
    let attempts = 0;
    const flaky: Connect = async (url) => {
      attempts++;
      if (attempts === 1) throw Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), { code: 'ECONNREFUSED' });
      return fakeDriver(() => [{ ok: 1 }]).connect(url);
    };
    const db = createTcpDb(LOCAL, flaky);

    await assert.rejects(db.query('SELECT 1'), (e: unknown) => {
      assert.ok(e instanceof DbError);
      assert.match(e.message, /unreachable.*ECONNREFUSED/);
      assert.equal(e.code, undefined);
      return true;
    });
    assert.deepEqual(await db.query('SELECT 1'), [{ ok: 1 }]);
    assert.equal(attempts, 2);
  });

  it('отклоняет неверную строку подключения сразу', () => {
    assert.throws(() => createTcpDb('not a url', fakeDriver().connect), DbError);
  });
});

describe('toDbError', () => {
  it('ошибка Postgres сохраняет код, сетевая — без кода', () => {
    assert.equal(toDbError(postgresError('duplicate key', '23505')).code, '23505');
    const net = toDbError(Object.assign(new Error('ECONNRESET'), { code: 'ECONNRESET' }));
    assert.equal(net.code, undefined);
    assert.match(net.message, /unreachable/);
  });
});
