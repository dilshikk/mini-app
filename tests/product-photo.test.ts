import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { afterEach, describe, it } from 'node:test';

import type { NextApiRequest, NextApiResponse } from 'next';

import { adminContext } from '@/lib/api-user';
import type { Db, Row, SqlParam } from '@/lib/db';
import {
  deleteProductPhoto,
  getProductPhotoFileId,
  loadProductPhotos,
  photosChatId,
  productPhotoCaption,
  uploadProductPhoto,
} from '@/lib/product-photo-store';
import { parseProductPhoto, parseProductPhotos, productPhotoUrl } from '@/lib/product-photos';
import { MAX_PHOTO_BYTES } from '@/lib/support-photo';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const dataUrl = (type: string, bytes: Uint8Array) => `data:image/${type};base64,${Buffer.from(bytes).toString('base64')}`;

/** База-заглушка: запоминает запросы и отдаёт заданные ответы по очереди. */
function fakeDb(responses: Row[][]): Db & { calls: Array<{ query: string; params: SqlParam[] }> } {
  const calls: Array<{ query: string; params: SqlParam[] }> = [];
  return {
    calls,
    async query<T extends Row = Row>(query: string, params: SqlParam[] = []): Promise<T[]> {
      calls.push({ query, params });
      return (responses.shift() ?? []) as T[];
    },
    async transaction() {
      throw new Error('unexpected transaction');
    },
  };
}

/** fetch-заглушка для sendPhoto: ответы по очереди, запоминает адреса. */
function fakeFetch(responses: Array<Response | Error>) {
  const calls: string[] = [];
  const fn = (async (url: string | URL | Request) => {
    calls.push(String(url));
    const next = responses.shift();
    if (!next || next instanceof Error) throw next ?? new Error('no response');
    return next;
  }) as typeof fetch;
  return Object.assign(fn, { calls });
}

const photoSent = (fileId: string) =>
  new Response(JSON.stringify({ ok: true, result: { photo: [{ file_id: 'small' }, { file_id: fileId }] } }));

describe('parseProductPhotos', () => {
  it('принимает известный товар с целой версией', () => {
    assert.deepEqual(parseProductPhoto({ productId: 'pet-500', version: 1700000000000 }), {
      productId: 'pet-500',
      version: 1700000000000,
    });
  });

  it('пропускает неизвестные товары и неверные версии', () => {
    const list = parseProductPhotos([
      { productId: 'pet-500', version: 1 },
      { productId: 'nope', version: 1 },
      { productId: 'pet-300', version: 1.5 },
      { productId: 'pet-300', version: '1' },
      { productId: 'pet-300', version: -1 },
      'мусор',
      null,
    ]);
    assert.deepEqual(list.map((p) => p.productId), ['pet-500']);
    assert.deepEqual(parseProductPhotos({ not: 'array' }), []);
  });

  it('адрес фото с версией для сброса кэша', () => {
    assert.equal(productPhotoUrl({ productId: 'pet-500', version: 42 }), '/api/product-photo/pet-500?v=42');
  });
});

describe('photosChatId', () => {
  it('PRODUCT_PHOTOS_CHAT_ID важнее чата менеджеров', () => {
    assert.equal(photosChatId({ PRODUCT_PHOTOS_CHAT_ID: '-100777', ADMIN_CHAT_ID: '-100111' }), '-100777');
    assert.equal(photosChatId({ ADMIN_CHAT_ID: '-100111' }), '-100111');
    assert.equal(photosChatId({ PRODUCT_PHOTOS_CHAT_ID: '  ', ADMIN_CHAT_ID: '-100111' }), '-100111');
    assert.equal(photosChatId({}), null);
  });
});

describe('productPhotoCaption', () => {
  it('название товара, id и кто загрузил', () => {
    const caption = productPhotoCaption('pet-500', 7);
    assert.match(caption, /Пластиковые стаканы ПЭТ \(500 мл\)/);
    assert.match(caption, /id: pet-500/);
    assert.match(caption, /Загрузил: 7/);
  });
});

describe('uploadProductPhoto', () => {
  const config = (fetchImpl: typeof fetch) => ({ token: 'T', chatId: '-100', fetchImpl });

  it('загружает в Telegram и сохраняет file_id самой крупной копии', async () => {
    const db = fakeDb([[{ version: '1700000000123' }]]);
    const fetchImpl = fakeFetch([photoSent('BIG')]);
    const result = await uploadProductPhoto(db, config(fetchImpl), 7, 'pet-500', dataUrl('jpeg', JPEG));
    assert.deepEqual(result, { kind: 'ok', photo: { productId: 'pet-500', version: 1700000000123 } });
    assert.deepEqual(fetchImpl.calls, ['https://api.telegram.org/botT/sendPhoto']);
    assert.equal(db.calls.length, 1);
    assert.deepEqual(db.calls[0].params, ['pet-500', 'BIG', 7]);
  });

  it('повторная загрузка заменяет фото (ON CONFLICT … DO UPDATE) и обновляет версию', async () => {
    const db = fakeDb([[{ version: '2' }]]);
    await uploadProductPhoto(db, config(fakeFetch([photoSent('NEW')])), 7, 'pet-500', dataUrl('jpeg', JPEG));
    const { query } = db.calls[0];
    assert.match(query, /ON CONFLICT \(product_id\) DO UPDATE SET/);
    assert.match(query, /file_id = EXCLUDED\.file_id/);
    assert.match(query, /updated_at = now\(\)/);
  });

  it('неизвестный товар — not-found, без загрузки и без базы', async () => {
    const db = fakeDb([]);
    const fetchImpl = fakeFetch([]);
    assert.deepEqual(await uploadProductPhoto(db, config(fetchImpl), 7, 'nope', dataUrl('jpeg', JPEG)), {
      kind: 'not-found',
    });
    assert.equal(fetchImpl.calls.length, 0);
    assert.equal(db.calls.length, 0);
  });

  it('не картинка, чужой формат или слишком большой файл — invalid-photo', async () => {
    const big = new Uint8Array(MAX_PHOTO_BYTES + 1);
    big.set(JPEG);
    const bad = [
      undefined,
      'https://example.com/a.jpg',
      dataUrl('gif', JPEG),
      dataUrl('png', new TextEncoder().encode('<script>')),
      dataUrl('jpeg', big),
    ];
    for (const raw of bad) {
      const fetchImpl = fakeFetch([]);
      const db = fakeDb([]);
      assert.deepEqual(await uploadProductPhoto(db, config(fetchImpl), 7, 'pet-500', raw), { kind: 'invalid-photo' });
      assert.equal(fetchImpl.calls.length, 0);
      assert.equal(db.calls.length, 0);
    }
  });

  it('нет токена или чата — not-configured', async () => {
    const db = fakeDb([]);
    const photo = dataUrl('jpeg', JPEG);
    const noToken = await uploadProductPhoto(db, { token: undefined, chatId: '-100' }, 7, 'pet-500', photo);
    const noChat = await uploadProductPhoto(db, { token: 'T', chatId: null }, 7, 'pet-500', photo);
    assert.equal(noToken.kind, 'not-configured');
    assert.equal(noChat.kind, 'not-configured');
    assert.equal(db.calls.length, 0);
  });

  it('Telegram не принял файл — upload-failed, база не меняется', async () => {
    const db = fakeDb([]);
    const fetchImpl = fakeFetch([new Response('{}', { status: 400 })]);
    assert.deepEqual(await uploadProductPhoto(db, config(fetchImpl), 7, 'pet-500', dataUrl('jpeg', JPEG)), {
      kind: 'upload-failed',
    });
    assert.equal(db.calls.length, 0);
  });
});

describe('чтение и удаление фото', () => {
  it('список фото: неизвестные товары пропускаются, версия из строки', async () => {
    const db = fakeDb([[{ product_id: 'pet-500', version: '10' }, { product_id: 'old-removed', version: '11' }]]);
    assert.deepEqual(await loadProductPhotos(db), [{ productId: 'pet-500', version: 10 }]);
  });

  it('file_id по товару; нет строки — null', async () => {
    assert.equal(await getProductPhotoFileId(fakeDb([[{ file_id: 'AgAC' }]]), 'pet-500'), 'AgAC');
    assert.equal(await getProductPhotoFileId(fakeDb([[]]), 'pet-500'), null);
  });

  it('удаление сообщает, было ли фото', async () => {
    assert.equal(await deleteProductPhoto(fakeDb([[{ product_id: 'pet-500' }]]), 'pet-500'), true);
    assert.equal(await deleteProductPhoto(fakeDb([[]]), 'pet-500'), false);
  });
});

// ---------- Права: adminContext с методами POST и DELETE ----------

const BOT_TOKEN = '123456:TEST-token';
const ENV_KEYS = ['BOT_TOKEN', 'ADMIN_IDS', 'DATABASE_URL'] as const;
const savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));

// Присваивание undefined в process.env записало бы строку "undefined": удаляем ключ
function setEnv(key: (typeof ENV_KEYS)[number], value: string | undefined) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

/** initData, подписанный так же, как это делает Telegram. */
function signInitData(userId: number): string {
  const fields = { auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: userId }) };
  const checkString = Object.entries(fields)
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');
  const secret = new Uint8Array(crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest());
  const hash = crypto.createHmac('sha256', secret).update(checkString).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}

type FakeRes = {
  setHeader(name: string, value: string): FakeRes;
  status(code: number): FakeRes;
  json(body: unknown): FakeRes;
};

function fakeRes() {
  const out: { status?: number; headers: Record<string, string> } = { headers: {} };
  const res: FakeRes = {
    setHeader(name, value) {
      out.headers[name] = value;
      return res;
    },
    status(code) {
      out.status = code;
      return res;
    },
    json() {
      return res;
    },
  };
  return { res: res as unknown as NextApiResponse, out };
}

const fakeReq = (method: string, body: Record<string, unknown> = {}) =>
  ({ method, body, headers: {}, cookies: {} }) as unknown as NextApiRequest;
const PHOTO_METHODS = ['POST', 'DELETE'] as const;

describe('adminContext для фото товаров', () => {
  afterEach(() => {
    for (const k of ENV_KEYS) setEnv(k, savedEnv[k]);
  });

  it('DELETE разрешён только там, где его явно указали', async () => {
    const plain = fakeRes();
    assert.equal(await adminContext(fakeReq('DELETE'), plain.res), null);
    assert.equal(plain.out.status, 405);
    assert.equal(plain.out.headers.Allow, 'POST');

    setEnv('BOT_TOKEN', BOT_TOKEN);
    const photo = fakeRes();
    assert.equal(await adminContext(fakeReq('DELETE'), photo.res, PHOTO_METHODS), null);
    // Метод прошёл, но без initData и cookie-сессии — 401, а не 405
    assert.equal(photo.out.status, 401);
  });

  it('GET на API загрузки — 405', async () => {
    const { res, out } = fakeRes();
    assert.equal(await adminContext(fakeReq('GET'), res, PHOTO_METHODS), null);
    assert.equal(out.status, 405);
    assert.equal(out.headers.Allow, 'POST, DELETE');
  });

  it('поддельная подпись — 401', async () => {
    setEnv('BOT_TOKEN', BOT_TOKEN);
    setEnv('ADMIN_IDS', '1');
    const { res, out } = fakeRes();
    const initData = 'auth_date=1&user=%7B%22id%22%3A1%7D&hash=bad';
    assert.equal(await adminContext(fakeReq('POST', { initData }), res, PHOTO_METHODS), null);
    assert.equal(out.status, 401);
  });

  it('не-админ с верной подписью — 403', async () => {
    setEnv('BOT_TOKEN', BOT_TOKEN);
    setEnv('ADMIN_IDS', '1');
    for (const method of PHOTO_METHODS) {
      const { res, out } = fakeRes();
      assert.equal(await adminContext(fakeReq(method, { initData: signInitData(2) }), res, PHOTO_METHODS), null);
      assert.equal(out.status, 403, method);
    }
  });

  it('админ проходит проверку прав (дальше — база: без DATABASE_URL 503)', async () => {
    setEnv('BOT_TOKEN', BOT_TOKEN);
    setEnv('ADMIN_IDS', '1');
    setEnv('DATABASE_URL', undefined);
    const { res, out } = fakeRes();
    assert.equal(await adminContext(fakeReq('DELETE', { initData: signInitData(1) }), res, PHOTO_METHODS), null);
    assert.equal(out.status, 503);
  });
});
