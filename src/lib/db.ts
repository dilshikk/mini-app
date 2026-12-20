/**
 * Клиент Postgres с двумя способами подключения, без изменений для остального кода:
 *
 * - Neon (`*.neon.tech`) — SQL-over-HTTP (тот же протокол, что у @neondatabase/serverless).
 *   Каждый запрос — один HTTPS-вызов, пул соединений не нужен. Так работает production на Vercel.
 * - Любой другой Postgres (локальный, Docker, свой сервер) — обычное TCP-подключение
 *   через драйвер `postgres`. Драйвер загружается только при первом запросе к такой базе.
 *
 * Значения в обоих режимах передаются строками, а Postgres выводит типы из колонок и `::type`,
 * поэтому SQL и разбор строк (`sql-values.ts`) одинаковы для обеих схем.
 */

export type SqlParam = string | number | boolean | null | undefined;
export type SqlQuery = { query: string; params?: SqlParam[] };
export type Row = Record<string, unknown>;

export interface Db {
  query<T extends Row = Row>(query: string, params?: SqlParam[]): Promise<T[]>;
  /** Все запросы выполняются одной транзакцией: ошибка в любом откатывает все. */
  transaction(queries: SqlQuery[]): Promise<Row[][]>;
}

export class DbError extends Error {
  /** SQLSTATE Postgres, например 23505 */
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = 'DbError';
    this.code = code;
    this.status = status;
  }
}

/** SQLSTATE: нарушение уникальности */
export const UNIQUE_VIOLATION = '23505';

export type DbDriver = 'neon-http' | 'postgres-tcp';

function hostOf(connectionString: string): string {
  let host = '';
  try {
    const url = new URL(connectionString);
    if (url.protocol === 'postgres:' || url.protocol === 'postgresql:') host = url.hostname;
  } catch {
    // ниже — одна понятная ошибка
  }
  if (!host) throw new DbError('DATABASE_URL is not a valid Postgres connection string');
  return host;
}

/** Neon — по HTTP, всё остальное (localhost, 127.0.0.1, свой сервер) — по TCP. */
export function driverFor(connectionString: string): DbDriver {
  const host = hostOf(connectionString);
  return host === 'neon.tech' || host.endsWith('.neon.tech') ? 'neon-http' : 'postgres-tcp';
}

/** ep-xxx.region.aws.neon.tech → https://api.region.aws.neon.tech/sql */
export function sqlEndpoint(connectionString: string): string {
  const host = hostOf(connectionString);
  if (!host.includes('.')) throw new DbError('DATABASE_URL is not a valid Postgres connection string');
  return `https://${host.replace(/^[^.]+\./, 'api.')}/sql`;
}

// Neon принимает параметры строками; типы Postgres выводит из колонок
const toParam = (p: SqlParam) => (p === null || p === undefined ? null : String(p));

const toBody = ({ query, params = [] }: SqlQuery) => ({ query, params: params.map(toParam) });

const unreachable = (e: unknown) =>
  new DbError(`Database is unreachable: ${e instanceof Error ? e.message : String(e)}`);

// ---------- Neon: SQL-over-HTTP ----------

function rowsOf(result: unknown): Row[] {
  const rows = result && typeof result === 'object' ? (result as { rows?: unknown }).rows : undefined;
  if (!Array.isArray(rows)) throw new DbError('Unexpected database response');
  return rows as Row[];
}

export function createHttpDb(connectionString: string, fetchFn: typeof fetch = fetch): Db {
  const endpoint = sqlEndpoint(connectionString);

  async function post(body: unknown): Promise<unknown> {
    let res: Response;
    try {
      res = await fetchFn(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': connectionString },
        body: JSON.stringify(body),
      });
    } catch (e) {
      throw unreachable(e);
    }

    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      // тело ошибки может быть не JSON
    }

    if (!res.ok) {
      const err = (json && typeof json === 'object' ? json : {}) as { message?: unknown; code?: unknown };
      const message = typeof err.message === 'string' ? err.message : `Database error (HTTP ${res.status})`;
      throw new DbError(message, typeof err.code === 'string' ? err.code : undefined, res.status);
    }
    return json;
  }

  return {
    async query<T extends Row = Row>(query: string, params: SqlParam[] = []) {
      return rowsOf(await post(toBody({ query, params }))) as T[];
    },
    async transaction(queries: SqlQuery[]) {
      if (queries.length === 0) return [];
      const json = await post({ queries: queries.map(toBody) });
      const results = json && typeof json === 'object' ? (json as { results?: unknown }).results : undefined;
      if (!Array.isArray(results)) throw new DbError('Unexpected database response');
      return results.map(rowsOf);
    },
  };
}

// ---------- Обычный Postgres: TCP ----------

/** То, что нужно от драйвера `postgres`: запрос с $1, $2 и транзакция на одном соединении. */
export type SqlRunner = {
  unsafe(query: string, params: (string | null)[]): PromiseLike<readonly Row[]>;
};
export type SqlClient = SqlRunner & {
  begin<T>(fn: (tx: SqlRunner) => Promise<T>): Promise<T>;
};
export type Connect = (connectionString: string) => Promise<SqlClient>;

/** Пул на 5 соединений; простаивающие закрываются через 20 секунд. */
export const connectPostgres: Connect = async (connectionString) => {
  const { default: postgres } = await import('postgres');
  const sql = postgres(connectionString, { max: 5, idle_timeout: 20, connect_timeout: 10, onnotice: () => {} });
  return {
    unsafe: (query, params) => sql.unsafe(query, params),
    begin: <T>(fn: (tx: SqlRunner) => Promise<T>) =>
      sql.begin((tx) => fn({ unsafe: (query, params) => tx.unsafe(query, params) })) as Promise<T>,
  };
};

/** Ошибка сервера Postgres (есть SQLSTATE) → DbError с тем же кодом; сеть → «unreachable». */
export function toDbError(e: unknown): DbError {
  if (e instanceof DbError) return e;
  const err = (e && typeof e === 'object' ? e : {}) as { name?: unknown; code?: unknown; message?: unknown };
  if (err.name === 'PostgresError' && typeof err.code === 'string') {
    return new DbError(typeof err.message === 'string' ? err.message : 'Database error', err.code);
  }
  return unreachable(e);
}

export function createTcpDb(connectionString: string, connect: Connect = connectPostgres): Db {
  hostOf(connectionString);
  let client: Promise<SqlClient> | null = null;

  const getClient = () => {
    client ??= connect(connectionString).catch((e: unknown) => {
      // Не кэшируем неудачное подключение: следующий запрос попробует снова
      client = null;
      throw e;
    });
    return client;
  };

  const run = async (runner: SqlRunner, { query, params = [] }: SqlQuery): Promise<Row[]> => [
    ...(await runner.unsafe(query, params.map(toParam))),
  ];

  return {
    async query<T extends Row = Row>(query: string, params: SqlParam[] = []) {
      try {
        return (await run(await getClient(), { query, params })) as T[];
      } catch (e) {
        throw toDbError(e);
      }
    },
    async transaction(queries: SqlQuery[]) {
      if (queries.length === 0) return [];
      try {
        const sql = await getClient();
        // Запросы идут по очереди на одном соединении; ошибка откатывает всю транзакцию
        return await sql.begin(async (tx) => {
          const results: Row[][] = [];
          for (const q of queries) results.push(await run(tx, q));
          return results;
        });
      } catch (e) {
        throw toDbError(e);
      }
    },
  };
}

// ---------- Выбор схемы ----------

export function createDb(connectionString: string, fetchFn: typeof fetch = fetch): Db {
  return driverFor(connectionString) === 'neon-http'
    ? createHttpDb(connectionString, fetchFn)
    : createTcpDb(connectionString);
}

// В `next dev` модули перезагружаются: храним клиент глобально, чтобы не плодить пулы соединений
const globalDb = globalThis as typeof globalThis & { __unicomDb?: { url: string; db: Db } };

/** База из DATABASE_URL или null, если переменная не задана. */
export function getDb(): Db | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (globalDb.__unicomDb?.url !== url) globalDb.__unicomDb = { url, db: createDb(url) };
  return globalDb.__unicomDb.db;
}
