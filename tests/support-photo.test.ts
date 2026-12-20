import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { downloadPhoto, sendPhoto } from '@/lib/bot';
import { largestPhotoId, MAX_PHOTO_BYTES, parsePhotoDataUrl, photoMimeFromPath } from '@/lib/support-photo';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);

const dataUrl = (type: string, bytes: Uint8Array) => `data:image/${type};base64,${Buffer.from(bytes).toString('base64')}`;

describe('parsePhotoDataUrl', () => {
  it('jpeg, png и webp с верной сигнатурой', () => {
    assert.deepEqual(parsePhotoDataUrl(dataUrl('jpeg', JPEG))?.mime, 'image/jpeg');
    assert.deepEqual(parsePhotoDataUrl(dataUrl('png', PNG))?.mime, 'image/png');
    assert.deepEqual(parsePhotoDataUrl(dataUrl('webp', WEBP))?.mime, 'image/webp');
    assert.deepEqual([...(parsePhotoDataUrl(dataUrl('jpeg', JPEG))?.bytes ?? [])], [...JPEG]);
  });

  it('содержимое не совпадает с типом — null (под видом картинки другой файл не прислать)', () => {
    assert.equal(parsePhotoDataUrl(dataUrl('jpeg', PNG)), null);
    assert.equal(parsePhotoDataUrl(dataUrl('png', new TextEncoder().encode('<script>alert(1)</script>'))), null);
  });

  it('другие форматы, пусто, мусор и не строка — null', () => {
    assert.equal(parsePhotoDataUrl(dataUrl('gif', JPEG)), null);
    assert.equal(parsePhotoDataUrl(dataUrl('svg+xml', JPEG)), null);
    assert.equal(parsePhotoDataUrl('data:image/jpeg;base64,'), null);
    assert.equal(parsePhotoDataUrl('data:image/jpeg;base64,не base64'), null);
    assert.equal(parsePhotoDataUrl('https://example.com/a.jpg'), null);
    assert.equal(parsePhotoDataUrl(42), null);
    assert.equal(parsePhotoDataUrl(undefined), null);
  });

  it('больше MAX_PHOTO_BYTES — null', () => {
    const big = new Uint8Array(MAX_PHOTO_BYTES + 1);
    big.set(JPEG);
    assert.equal(parsePhotoDataUrl(dataUrl('jpeg', big)), null);
  });
});

describe('largestPhotoId', () => {
  it('последний (самый крупный) размер', () => {
    assert.equal(largestPhotoId([{ file_id: 'small' }, { file_id: 'big' }]), 'big');
    assert.equal(largestPhotoId([{ file_id: 'small' }, { file_id: '' }]), 'small');
  });

  it('нет фото — null', () => {
    for (const raw of [undefined, null, [], 'x', [{}], [{ file_id: 1 }]]) assert.equal(largestPhotoId(raw), null);
  });
});

describe('photoMimeFromPath', () => {
  it('тип по расширению, по умолчанию jpeg', () => {
    assert.equal(photoMimeFromPath('photos/file_1.PNG'), 'image/png');
    assert.equal(photoMimeFromPath('photos/file_1.webp'), 'image/webp');
    assert.equal(photoMimeFromPath('photos/file_1.jpg'), 'image/jpeg');
    assert.equal(photoMimeFromPath('photos/file_1'), 'image/jpeg');
  });
});

/** fetch-заглушка: ответы по очереди, запоминает адреса и тела. */
function fakeFetch(responses: Array<Response | Error>) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fn = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    const next = responses.shift();
    if (!next || next instanceof Error) throw next ?? new Error('no response');
    return next;
  }) as typeof fetch;
  return Object.assign(fn, { calls });
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });

describe('sendPhoto', () => {
  it('файл — multipart, возвращает file_id самой крупной копии', async () => {
    const fetchImpl = fakeFetch([json({ ok: true, result: { photo: [{ file_id: 's' }, { file_id: 'L' }] } })]);
    const fileId = await sendPhoto('T', '-100', { mime: 'image/jpeg', bytes: JPEG }, 'подпись', fetchImpl);
    assert.equal(fileId, 'L');
    assert.equal(fetchImpl.calls[0].url, 'https://api.telegram.org/botT/sendPhoto');
    assert.ok(fetchImpl.calls[0].init?.body instanceof FormData);
  });

  it('file_id — JSON без повторной загрузки', async () => {
    const fetchImpl = fakeFetch([json({ ok: true, result: { photo: [{ file_id: 'L' }] } })]);
    await sendPhoto('T', '-100', 'AgAC', 'подпись', fetchImpl);
    assert.deepEqual(JSON.parse(String(fetchImpl.calls[0].init?.body)).photo, 'AgAC');
  });

  it('ошибка Telegram или сети — null без исключения', async () => {
    assert.equal(await sendPhoto('T', '-100', 'AgAC', '', fakeFetch([json({ ok: false }, 400)])), null);
    assert.equal(await sendPhoto('T', '-100', 'AgAC', '', fakeFetch([new Error('offline')])), null);
  });
});

describe('downloadPhoto', () => {
  it('getFile → файловый сервер, тип по расширению', async () => {
    const fetchImpl = fakeFetch([json({ ok: true, result: { file_path: 'photos/file_1.png' } }), new Response(PNG)]);
    const photo = await downloadPhoto('T', 'AgAC+/=', fetchImpl);
    assert.equal(photo?.mime, 'image/png');
    assert.equal(photo?.bytes.byteLength, PNG.length);
    assert.equal(fetchImpl.calls[0].url, 'https://api.telegram.org/botT/getFile?file_id=AgAC%2B%2F%3D');
    assert.equal(fetchImpl.calls[1].url, 'https://api.telegram.org/file/botT/photos/file_1.png');
  });

  it('подозрительный путь не подставляется в адрес', async () => {
    for (const path of ['../secret', 'photos/../../x', 'a b.jpg', '']) {
      const fetchImpl = fakeFetch([json({ ok: true, result: { file_path: path } })]);
      assert.equal(await downloadPhoto('T', 'AgAC', fetchImpl), null, path);
      assert.equal(fetchImpl.calls.length, 1);
    }
  });

  it('нет файла или сбой — null', async () => {
    assert.equal(await downloadPhoto('T', 'AgAC', fakeFetch([json({ ok: false }, 400)])), null);
    assert.equal(await downloadPhoto('T', 'AgAC', fakeFetch([new Error('offline')])), null);
  });
});
