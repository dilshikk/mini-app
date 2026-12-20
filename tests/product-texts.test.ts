import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { getProduct, searchProducts } from '@/data/catalog';
import { adminProducts } from '@/lib/admin-products';
import { applyCustomCatalog, EMPTY_CUSTOM_CATALOG, parseCustomCatalog } from '@/lib/custom-catalog';
import { DbError, type Db, type Row, type SqlParam } from '@/lib/db';
import { deleteProductText, loadProductTexts, saveProductText } from '@/lib/product-text-store';
import {
  applyProductTexts,
  baseTextOf,
  isCodeProduct,
  parseProductText,
  parseProductTexts,
  parseTextInput,
  sameAsBase,
} from '@/lib/product-texts';

const NAME = { ru: 'Стаканы ПЭТ премиум', uz: 'Premium PET stakanlar' };
const DESC = { ru: 'Новое описание', uz: '' };

function fakeDb(responses: Array<Row[] | Error>): Db & { calls: Array<{ query: string; params: SqlParam[] }> } {
  const calls: Array<{ query: string; params: SqlParam[] }> = [];
  return {
    calls,
    async query<T extends Row = Row>(query: string, params: SqlParam[] = []): Promise<T[]> {
      calls.push({ query, params });
      const next = responses.shift() ?? [];
      if (next instanceof Error) throw next;
      return next as T[];
    },
    async transaction() {
      throw new Error('unexpected transaction');
    },
  };
}

afterEach(() => {
  applyProductTexts([]);
  applyCustomCatalog(EMPTY_CUSTOM_CATALOG);
});

describe('parseTextInput', () => {
  it('пустой язык берёт текст другого, описание необязательно', () => {
    assert.deepEqual(parseTextInput({ name: { ru: 'Стакан', uz: '' } }), {
      ok: true,
      value: { name: { ru: 'Стакан', uz: 'Стакан' }, desc: { ru: '', uz: '' } },
    });
  });

  it('ошибки: нет названия, длинное название, длинное описание', () => {
    assert.deepEqual(parseTextInput({ name: { ru: ' ', uz: '' } }), { ok: false, error: 'name' });
    assert.deepEqual(parseTextInput({ name: { ru: 'я'.repeat(121), uz: '' } }), { ok: false, error: 'name' });
    assert.deepEqual(parseTextInput({ name: NAME, desc: { ru: 'я'.repeat(1001), uz: '' } }), { ok: false, error: 'desc' });
    assert.deepEqual(parseTextInput(null), { ok: false, error: 'name' });
  });
});

describe('какие товары меняются', () => {
  it('только товары из кода, свои товары (#6) — нет', () => {
    assert.equal(isCodeProduct('pet-500'), true);
    assert.equal(isCodeProduct('c-abc12345'), false);
    assert.equal(isCodeProduct('nope'), false);
    assert.equal(parseProductText({ productId: 'c-abc12345', name: NAME }), null);
    assert.equal(parseProductText({ productId: 'nope', name: NAME }), null);
  });

  it('список: неверные записи и повторы пропускаются', () => {
    const list = parseProductTexts([
      { productId: 'pet-500', name: NAME, desc: DESC },
      { productId: 'pet-500', name: { ru: 'Повтор', uz: '' } },
      { productId: 'pet-300', name: { ru: '', uz: '' } },
      'мусор',
    ]);
    assert.deepEqual(list.map((t) => t.name.ru), [NAME.ru]);
    assert.deepEqual(parseProductTexts({ not: 'array' }), []);
  });
});

describe('applyProductTexts', () => {
  it('меняет название и описание, цену не трогает', () => {
    applyProductTexts(parseProductTexts([{ productId: 'pet-500', name: NAME, desc: DESC }]));
    const p = getProduct('pet-500');
    assert.equal(p?.name.uz, NAME.uz);
    assert.deepEqual(p?.desc, { ru: 'Новое описание', uz: 'Новое описание' });
    assert.equal(p?.price, 190000);
    // Поиск находит товар по новому названию
    assert.ok(searchProducts('премиум').some((x) => x.id === 'pet-500'));
  });

  it('удалённая правка возвращает текст из кода', () => {
    applyProductTexts(parseProductTexts([{ productId: 'pet-500', name: NAME }]));
    applyProductTexts([]);
    assert.equal(getProduct('pet-500')?.name.ru, 'Пластиковые стаканы ПЭТ (500 мл)');
    assert.deepEqual(baseTextOf('pet-500')?.name, getProduct('pet-500')?.name);
  });

  it('заказ получает название из правки', () => {
    applyProductTexts(parseProductTexts([{ productId: 'pet-500', name: NAME }]));
    assert.equal(getProduct('pet-500')?.name.ru, NAME.ru);
  });

  it('свои товары из админки (#6) не трогает', () => {
    applyCustomCatalog(
      parseCustomCatalog({
        categories: [],
        products: [
          { id: 'c-abc12345', category: 'bags', name: { ru: 'Свой', uz: '' }, packSize: 10, price: 100, stock: 10 },
        ],
      }),
    );
    applyProductTexts([]);
    assert.equal(getProduct('c-abc12345')?.name.ru, 'Свой');
  });

  it('текст как в коде распознаётся', () => {
    const base = baseTextOf('pet-500');
    assert.ok(base);
    assert.equal(sameAsBase('pet-500', base), true);
    assert.equal(sameAsBase('pet-500', { ...base, name: NAME }), false);
  });
});

describe('adminProducts с текстами', () => {
  it('у товаров из кода есть текст из кода и правка', () => {
    const [text] = parseProductTexts([{ productId: 'pet-500', name: NAME }]);
    const list = adminProducts([], [], EMPTY_CUSTOM_CATALOG, [text]);
    const pet = list.find((p) => p.id === 'pet-500');
    assert.equal(pet?.text?.override?.name.ru, NAME.ru);
    assert.equal(pet?.text?.base.name.ru, 'Пластиковые стаканы ПЭТ (500 мл)');
    assert.equal(list.find((p) => p.id === 'pet-300')?.text?.override, null);
  });
});

describe('хранение текстов', () => {
  it('нет таблицы (миграция 020 не применена) — пустой список', async () => {
    const db = fakeDb([new DbError('relation "product_texts" does not exist', '42P01')]);
    assert.deepEqual(await loadProductTexts(db), []);
  });

  it('другие ошибки базы пробрасываются', async () => {
    const db = fakeDb([new DbError('boom', '57P01')]);
    await assert.rejects(loadProductTexts(db));
  });

  it('читает строки и пропускает неизвестные товары', async () => {
    const db = fakeDb([
      [
        { product_id: 'pet-500', name_ru: NAME.ru, name_uz: NAME.uz, desc_ru: '', desc_uz: '' },
        { product_id: 'deleted-1', name_ru: 'x', name_uz: 'x', desc_ru: '', desc_uz: '' },
      ],
    ]);
    const list = await loadProductTexts(db);
    assert.deepEqual(list.map((t) => t.productId), ['pet-500']);
  });

  it('сохранение и удаление — параметрами', async () => {
    const db = fakeDb([[], []]);
    const [text] = parseProductTexts([{ productId: 'pet-500', name: NAME, desc: DESC }]);
    await saveProductText(db, text, 7);
    await deleteProductText(db, 'pet-500');
    assert.match(db.calls[0].query, /ON CONFLICT \(product_id\) DO UPDATE/);
    assert.deepEqual(db.calls[0].params, ['pet-500', NAME.ru, NAME.uz, DESC.ru, DESC.ru, 7]);
    assert.deepEqual(db.calls[1].params, ['pet-500']);
  });
});
