import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { categories, getCategory, getProduct, productsFor } from '@/data/catalog';
import { baseOf, applyOverrides, parseOverride } from '@/lib/catalog-overrides';
import { checkCategoryForm, checkProductForm, productFieldsOf, toInt } from '@/lib/catalog-form';
import {
  applyCustomCatalog,
  EMPTY_CUSTOM_CATALOG,
  parseCustomCatalog,
  parseProductDetails,
  parseStartValues,
  visibleCatalog,
  type CustomCatalog,
} from '@/lib/custom-catalog';
import { insertCustomProduct, loadCustomCatalog } from '@/lib/custom-catalog-store';
import { isCustomCategorySlug, isCustomProductId, newCustomId } from '@/lib/custom-ids';
import { DbError, UNIQUE_VIOLATION, type Db, type Row, type SqlParam } from '@/lib/db';
import { parseProductPhoto } from '@/lib/product-photos';

const CAT = 'cat-abc12345';
const PROD = 'c-abc12345';

const rawCatalog = {
  categories: [{ slug: CAT, title: { ru: 'Салфетки', uz: '' }, hidden: false }],
  products: [
    {
      id: PROD,
      category: CAT,
      name: { ru: 'Салфетки белые', uz: 'Oq salfetkalar' },
      desc: { ru: 'Мягкие', uz: '' },
      volume: null,
      packSize: 100,
      price: 50000,
      stock: 10000,
      hidden: false,
    },
  ],
};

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
  applyCustomCatalog(EMPTY_CUSTOM_CATALOG);
  applyOverrides([]);
});

describe('id своих товаров и категорий', () => {
  it('формат не пересекается с товарами и категориями из кода', () => {
    assert.equal(isCustomProductId(PROD), true);
    assert.equal(isCustomProductId('pet-500'), false);
    assert.equal(isCustomProductId('container-sushi'), false);
    assert.equal(isCustomProductId('c-ABC12345'), false);
    assert.equal(isCustomCategorySlug(CAT), true);
    assert.equal(isCustomCategorySlug('plastic-cups'), false);
    assert.equal(isCustomCategorySlug('sale'), false);
  });

  it('новый id подходит под формат', () => {
    const fixed = (size: number) => Array.from({ length: size }, (_, i) => i);
    assert.equal(newCustomId('c', fixed), 'c-abcdefgh');
    assert.equal(newCustomId('cat', fixed), 'cat-abcdefgh');
    assert.equal(isCustomProductId(newCustomId('c')), true);
    assert.equal(isCustomCategorySlug(newCustomId('cat')), true);
  });
});

describe('parseCustomCatalog', () => {
  it('пустой язык берёт текст другого', () => {
    const c = parseCustomCatalog(rawCatalog);
    assert.deepEqual(c.categories[0].title, { ru: 'Салфетки', uz: 'Салфетки' });
    assert.deepEqual(c.products[0].desc, { ru: 'Мягкие', uz: 'Мягкие' });
  });

  it('пропускает неверные id, неизвестные категории, повторы и плохие числа', () => {
    const base = rawCatalog.products[0];
    const c = parseCustomCatalog({
      categories: [...rawCatalog.categories, { slug: 'plastic-cups', title: { ru: 'Взлом', uz: '' } }],
      products: [
        base,
        { ...base },
        { ...base, id: 'pet-500' },
        { ...base, id: 'c-zzzzzzzz', category: 'cat-nothere1' },
        { ...base, id: 'c-yyyyyyyy', price: 0 },
        { ...base, id: 'c-xxxxxxxx', packSize: 1.5 },
        { ...base, id: 'c-wwwwwwww', name: { ru: ' ', uz: '' } },
        { ...base, id: 'c-vvvvvvvv', category: 'paper-cups' },
      ],
    });
    assert.deepEqual(c.categories.map((x) => x.slug), [CAT]);
    assert.deepEqual(c.products.map((p) => p.id), [PROD, 'c-vvvvvvvv']);
  });

  it('не объект — пустой каталог', () => {
    assert.deepEqual(parseCustomCatalog(null), EMPTY_CUSTOM_CATALOG);
    assert.deepEqual(parseCustomCatalog([1, 2]), EMPTY_CUSTOM_CATALOG);
  });
});

describe('visibleCatalog', () => {
  it('убирает скрытые товары и товары скрытых категорий', () => {
    const c = parseCustomCatalog(rawCatalog);
    const twoCats: CustomCatalog = {
      categories: [...c.categories, { slug: 'cat-hidden01', title: { ru: 'Архив', uz: 'Архив' }, hidden: true }],
      products: [
        c.products[0],
        { ...c.products[0], id: 'c-hidden01', hidden: true },
        { ...c.products[0], id: 'c-incat001', category: 'cat-hidden01' },
      ],
    };
    const v = visibleCatalog(twoCats);
    assert.deepEqual(v.categories.map((x) => x.slug), [CAT]);
    assert.deepEqual(v.products.map((p) => p.id), [PROD]);
  });
});

describe('applyCustomCatalog', () => {
  it('добавляет товар и категорию в общий каталог', () => {
    applyCustomCatalog(parseCustomCatalog(rawCatalog));
    assert.equal(getCategory(CAT)?.title.ru, 'Салфетки');
    assert.equal(getProduct(PROD)?.price, 50000);
    assert.deepEqual(productsFor(CAT).map((p) => p.id), [PROD]);
    assert.deepEqual(baseOf(PROD), { price: 50000, oldPrice: null, stock: 10000 });
  });

  it('новый список заменяет старый, товары из кода остаются', () => {
    const before = categories.length;
    applyCustomCatalog(parseCustomCatalog(rawCatalog));
    applyCustomCatalog(parseCustomCatalog(rawCatalog));
    assert.equal(categories.length, before + 1);
    applyCustomCatalog(EMPTY_CUSTOM_CATALOG);
    assert.equal(categories.length, before);
    assert.equal(getProduct(PROD), undefined);
    assert.equal(baseOf(PROD), undefined);
    assert.equal(getProduct('pet-500')?.price, 190000);
    assert.ok(baseOf('pet-500'));
  });

  it('правки цен работают и сбрасываются к значениям при создании', () => {
    applyCustomCatalog(parseCustomCatalog(rawCatalog));
    applyOverrides([{ productId: PROD, price: 45000, oldPrice: 50000, stock: 300 }]);
    assert.equal(getProduct(PROD)?.price, 45000);
    assert.equal(getProduct(PROD)?.oldPrice, 50000);
    applyOverrides([]);
    assert.equal(getProduct(PROD)?.price, 50000);
    assert.equal(getProduct(PROD)?.stock, 10000);
  });
});

describe('правки и фото своих товаров', () => {
  it('принимаются по формату id до загрузки каталога', () => {
    assert.ok(parseOverride({ productId: PROD, price: 100, oldPrice: null, stock: 5 }));
    assert.ok(parseProductPhoto({ productId: PROD, version: 1 }));
    assert.equal(parseOverride({ productId: 'nope', price: 100, oldPrice: null, stock: 5 }), null);
    assert.equal(parseProductPhoto({ productId: 'nope', version: 1 }), null);
  });
});

describe('проверка полей', () => {
  const known = (slug: string) => slug === 'plastic-cups';
  const good = { category: 'plastic-cups', name: { ru: 'Стакан', uz: '' }, packSize: 50 };

  it('детали товара', () => {
    assert.equal(parseProductDetails(good, known).ok, true);
    const err = (raw: unknown) => {
      const r = parseProductDetails(raw, known);
      return r.ok ? null : r.error;
    };
    assert.equal(err({ ...good, category: 'bags' }), 'category');
    assert.equal(err({ ...good, name: { ru: '', uz: '' } }), 'name');
    assert.equal(err({ ...good, name: { ru: 'я'.repeat(121), uz: '' } }), 'name');
    assert.equal(err({ ...good, desc: { ru: 5, uz: '' } }), 'desc');
    assert.equal(err({ ...good, volume: '1'.repeat(21) }), 'volume');
    assert.equal(err({ ...good, packSize: 0 }), 'pack_size');
    assert.equal(err({ ...good, packSize: '50' }), 'pack_size');
  });

  it('цена и остаток при создании', () => {
    assert.deepEqual(parseStartValues({ price: 100, stock: 0 }), { ok: true, value: { price: 100, stock: 0 } });
    assert.deepEqual(parseStartValues({ price: 0, stock: 1 }), { ok: false, error: 'price' });
    assert.deepEqual(parseStartValues({ price: 1, stock: -1 }), { ok: false, error: 'stock' });
    assert.deepEqual(parseStartValues({ price: 1 }), { ok: false, error: 'stock' });
  });

  it('формы админки', () => {
    assert.equal(toInt(' 12 500 '), 12500);
    assert.ok(Number.isNaN(toInt('12.5')));
    assert.ok(Number.isNaN(toInt('')));
    const fields = { ...productFieldsOf(null, 'plastic-cups'), nameRu: 'Стакан', packSize: '50', price: '1 000', stock: '500' };
    assert.equal(checkProductForm(fields, true, known), null);
    assert.equal(checkProductForm({ ...fields, price: '' }, true, known), 'price');
    // При изменении цена не нужна: её меняет обычная правка
    assert.equal(checkProductForm({ ...fields, price: '' }, false, known), null);
    assert.equal(checkCategoryForm({ titleRu: '', titleUz: '', hidden: false }), 'title');
    assert.equal(checkCategoryForm({ titleRu: '', titleUz: 'Salfetkalar', hidden: true }), null);
  });
});

describe('хранение', () => {
  it('нет таблиц (миграция 019 не применена) — пустой каталог', async () => {
    const missing = new DbError('relation "custom_categories" does not exist', '42P01');
    const db = fakeDb([missing, missing]);
    assert.deepEqual(await loadCustomCatalog(db), EMPTY_CUSTOM_CATALOG);
  });

  it('читает строки Neon (числа и boolean строками)', async () => {
    const db = fakeDb([
      [{ slug: CAT, title_ru: 'Салфетки', title_uz: 'Salfetkalar', hidden: 'f' }],
      [
        {
          id: PROD,
          category: CAT,
          name_ru: 'Салфетки белые',
          name_uz: '',
          desc_ru: '',
          desc_uz: '',
          volume: null,
          pack_size: '100',
          price: '50000',
          stock: '10000',
          hidden: 't',
        },
      ],
    ]);
    const c = await loadCustomCatalog(db);
    assert.equal(c.categories[0].hidden, false);
    assert.equal(c.products[0].hidden, true);
    assert.equal(c.products[0].packSize, 100);
    assert.equal(c.products[0].name.uz, 'Салфетки белые');
  });

  it('совпадение id при добавлении — берётся другой', async () => {
    const db = fakeDb([new DbError('duplicate', UNIQUE_VIOLATION), []]);
    const ids = ['c-first001', 'c-second01'];
    const product = parseCustomCatalog(rawCatalog).products[0];
    const id = await insertCustomProduct(db, product, 7, () => ids.shift() ?? 'c-none0000');
    assert.equal(id, 'c-second01');
    assert.equal(db.calls.length, 2);
    assert.equal(db.calls[1].params[0], 'c-second01');
    assert.match(db.calls[1].query, /INSERT INTO custom_products/);
  });
});
