import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { photoResultFromResponse } from '@/lib/admin-photo-client';
import { adminProducts } from '@/lib/admin-products';
import { dataUrlBytes, squareCrop } from '@/lib/photo-crop';

describe('squareCrop', () => {
  it('горизонтальное фото — квадрат по центру по ширине', () => {
    assert.deepEqual(squareCrop(4000, 3000), { sx: 500, sy: 0, side: 3000 });
  });

  it('вертикальное фото — квадрат по центру по высоте', () => {
    assert.deepEqual(squareCrop(1080, 1920), { sx: 0, sy: 420, side: 1080 });
  });

  it('квадрат остаётся как есть, нечётная разница округляется вниз', () => {
    assert.deepEqual(squareCrop(800, 800), { sx: 0, sy: 0, side: 800 });
    assert.deepEqual(squareCrop(801, 800), { sx: 0, sy: 0, side: 800 });
  });

  it('картинка без размеров — null', () => {
    assert.equal(squareCrop(0, 100), null);
    assert.equal(squareCrop(100, Number.NaN), null);
  });
});

describe('dataUrlBytes', () => {
  const url = (bytes: number) => `data:image/webp;base64,${Buffer.alloc(bytes, 7).toString('base64')}`;

  it('считает байты с учётом «=» в конце', () => {
    for (const n of [1, 2, 3, 4, 149_999, 150_000]) assert.equal(dataUrlBytes(url(n)), n);
  });
});

describe('photoResultFromResponse', () => {
  it('успешная загрузка — фото с версией', () => {
    assert.deepEqual(photoResultFromResponse(200, { photo: { productId: 'pet-500', version: 5 } }), {
      status: 'ok',
      photo: { productId: 'pet-500', version: 5 },
    });
  });

  it('успешное удаление — photo: null', () => {
    assert.deepEqual(photoResultFromResponse(200, { photo: null }), { status: 'ok', photo: null });
  });

  it('успешный статус с мусором в ответе — ошибка, а не «сохранено»', () => {
    assert.deepEqual(photoResultFromResponse(200, null), { status: 'error' });
    assert.deepEqual(photoResultFromResponse(200, { photo: { productId: 'nope', version: 1 } }), { status: 'error' });
  });

  it('понятные причины ошибок', () => {
    assert.equal(photoResultFromResponse(400, { error: 'Invalid photo' }).status, 'invalid');
    assert.equal(photoResultFromResponse(413, null).status, 'too-large');
    assert.equal(photoResultFromResponse(403, null).status, 'forbidden');
    assert.equal(photoResultFromResponse(401, null).status, 'forbidden');
    assert.equal(photoResultFromResponse(503, { error: 'Photos are not configured' }).status, 'not-configured');
    assert.equal(photoResultFromResponse(503, { error: 'Failed to save photo' }).status, 'error');
    assert.equal(photoResultFromResponse(502, null).status, 'error');
  });
});

describe('adminProducts с фото', () => {
  it('фото попадает только к своему товару', () => {
    const list = adminProducts([], [{ productId: 'pet-500', version: 9 }]);
    assert.deepEqual(list.find((p) => p.id === 'pet-500')?.photo, { productId: 'pet-500', version: 9 });
    assert.ok(list.filter((p) => p.id !== 'pet-500').every((p) => p.photo === null));
  });

  it('без списка фото — у всех null', () => {
    assert.ok(adminProducts([]).every((p) => p.photo === null));
  });
});
