import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { applyProductPhotos, productImageSources, shopPhotoOf } from '@/lib/product-photos';

describe('productImageSources', () => {
  it('порядок: фото из админки → image из каталога', () => {
    assert.deepEqual(productImageSources({ productId: 'pet-500', version: 7 }, '/products/pet-500.jpg'), [
      '/api/product-photo/pet-500?v=7',
      '/products/pet-500.jpg',
    ]);
  });

  it('без фото из админки — только image из каталога', () => {
    assert.deepEqual(productImageSources(null, '/products/pet-500.jpg'), ['/products/pet-500.jpg']);
  });

  it('ни фото, ни image — пустой список (показывается заглушка)', () => {
    assert.deepEqual(productImageSources(null), []);
    assert.deepEqual(productImageSources(null, ''), []);
  });

  it('новая версия фото даёт новый адрес — кэш не покажет старое', () => {
    const [before] = productImageSources({ productId: 'pet-500', version: 1 });
    const [after] = productImageSources({ productId: 'pet-500', version: 2 });
    assert.notEqual(before, after);
  });
});

describe('фото магазина (applyProductPhotos)', () => {
  afterEach(() => applyProductPhotos([]));

  it('по умолчанию фото нет', () => {
    assert.equal(shopPhotoOf('pet-500'), null);
  });

  it('запоминает фото из /api/catalog', () => {
    applyProductPhotos([{ productId: 'pet-500', version: 3 }]);
    assert.deepEqual(shopPhotoOf('pet-500'), { productId: 'pet-500', version: 3 });
    assert.equal(shopPhotoOf('pet-300'), null);
  });

  it('новый список заменяет старый: удалённое в админке фото пропадает', () => {
    applyProductPhotos([
      { productId: 'pet-500', version: 3 },
      { productId: 'pet-300', version: 4 },
    ]);
    applyProductPhotos([{ productId: 'pet-300', version: 5 }]);
    assert.equal(shopPhotoOf('pet-500'), null);
    assert.deepEqual(shopPhotoOf('pet-300'), { productId: 'pet-300', version: 5 });
  });
});
