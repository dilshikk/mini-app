#!/usr/bin/env node
// Применяет SQL-миграции из db/migrations к базе из DATABASE_URL.
// Запуск: pnpm db:migrate (адрес берётся из .env.local / .env, как у Next.js)
// или явно: DATABASE_URL=postgresql://... pnpm db:migrate
// Neon (*.neon.tech) — по HTTP, любой другой Postgres (например, локальный) — по TCP.
// Каждая миграция применяется один раз и целиком; отметки хранятся в schema_migrations.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

// Как Next.js: переменные окружения важнее файлов, .env.local важнее .env.
// loadEnvFile не перезаписывает уже заданные переменные, поэтому порядок — от важного к общему.
for (const file of ['.env.local', '.env']) {
  if (existsSync(file) && typeof process.loadEnvFile === 'function') process.loadEnvFile(file);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL не задан. Добавьте его в .env или запустите: DATABASE_URL=postgresql://... pnpm db:migrate');
  process.exit(1);
}

let host = '';
try {
  host = new URL(url).hostname;
} catch {
  // ниже — понятная ошибка
}
if (!host) {
  console.error('DATABASE_URL не похож на адрес Postgres. Пример: postgresql://user:password@127.0.0.1:5432/my_base');
  process.exit(1);
}
const isNeon = host === 'neon.tech' || host.endsWith('.neon.tech');

const CREATE_TABLE =
  'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())';

// ---------- Neon: SQL-over-HTTP ----------

function neonClient() {
  const endpoint = `https://${host.replace(/^[^.]+\./, 'api.')}/sql`;

  async function post(body) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': url },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${text}`);
    return JSON.parse(text);
  }

  // HTTP-протокол выполняет по одному оператору на запрос: делим файл по «;» в конце строки
  const statements = (sql) =>
    sql
      .replace(/^\s*--.*$/gm, '')
      .split(/;\s*$/m)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((query) => ({ query, params: [] }));

  return {
    async init() {
      await post({ query: CREATE_TABLE, params: [] });
      return (await post({ query: 'SELECT name FROM schema_migrations', params: [] })).rows.map((r) => r.name);
    },
    async apply(file, sql) {
      const queries = statements(sql);
      queries.push({ query: 'INSERT INTO schema_migrations (name) VALUES ($1)', params: [file] });
      // Одна транзакция на файл: при ошибке миграция не применится наполовину
      await post({ queries });
    },
    async close() {},
  };
}

// ---------- Обычный Postgres: TCP ----------

async function tcpClient() {
  const { default: postgres } = await import('postgres');
  const sql = postgres(url, { max: 1, connect_timeout: 10, onnotice: () => {} });

  return {
    async init() {
      await sql.unsafe(CREATE_TABLE);
      return (await sql.unsafe('SELECT name FROM schema_migrations')).map((r) => r.name);
    },
    async apply(file, text) {
      // Простой протокол выполняет весь файл целиком, делить по «;» не нужно.
      // Одна транзакция на файл: при ошибке миграция не применится наполовину
      await sql.begin(async (tx) => {
        await tx.unsafe(text);
        await tx.unsafe('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      });
    },
    close: () => sql.end({ timeout: 5 }),
  };
}

const db = isNeon ? neonClient() : await tcpClient();
console.log(isNeon ? `База Neon: ${host} (HTTP)` : `База Postgres: ${host} (TCP)`);

try {
  const applied = new Set(await db.init());
  const dir = new URL('../db/migrations/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`= ${file} (уже применена)`);
      continue;
    }
    await db.apply(file, readFileSync(new URL(file, dir), 'utf8'));
    console.log(`+ ${file}`);
  }
  console.log('Готово');
} catch (e) {
  console.error(`Ошибка миграции: ${e instanceof Error ? e.message : String(e)}`);
  process.exitCode = 1;
} finally {
  await db.close();
}
