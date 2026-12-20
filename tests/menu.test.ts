import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { countLabel, langFromTelegram, pickLang } from '@/lib/i18n';
import {
  absoluteUrl,
  findGroup,
  groupCategories,
  groupKey,
  groupOfCategory,
  normalizeMenu,
  parseId,
  popularDishes,
  relatedDishes,
  searchDishes,
} from '@/lib/menu';

const SITE = 'https://mado.uz';

const RAW = {
  sections: [
    { id: 1, slug: 'food', label: 'Кухня', label_ru: 'Кухня', label_uz: 'Oshxona', label_en: 'Food', label_tr: null },
    { id: 2, slug: 'empty', label: 'Пусто', label_ru: 'Пусто' },
  ],
  categories: [
    { id: 10, label: 'Супы', label_ru: 'Супы', label_en: 'Soups', section_id: 1, image_url: '/uploads/soups.jpg' },
    { id: 11, label: 'Без блюд', label_ru: 'Без блюд', section_id: 1, image_url: null },
    { id: 12, label: 'Десерты', label_ru: 'Десерты', section_id: null, image_url: '__hidden__/uploads/d.jpg' },
  ],
  dishes: [
    {
      id: 100, category_id: 10, name_ru: 'Шурпа', name_uz: 'Sho‘rva', name_en: 'Shurpa', name_tr: '',
      description_ru: 'Суп из баранины', price: '45000.00', image_url: 'http://localhost:3000/uploads/shurpa.jpg',
      status: 'published', is_new: true, is_signature: false, is_vegetarian: false, is_spicy: true,
    },
    { id: 101, category_id: 10, name_ru: 'Черновик', price: 1000, status: 'draft' },
    { id: 102, category_id: 12, name_ru: 'Чизкейк', price: 32000, status: 'published', image_url: null, is_signature: true },
    { id: 103, category_id: 99, name_ru: 'Без категории', price: 1, status: 'published' },
    { id: 104, category_id: 10, name_ru: 'Лагман', price: 40000, status: 'published' },
  ],
};

describe('absoluteUrl', () => {
  it('дополняет адреса /uploads до https://mado.uz/uploads', () => {
    assert.equal(absoluteUrl('/uploads/a.jpg', SITE), 'https://mado.uz/uploads/a.jpg');
    assert.equal(absoluteUrl('uploads/a.jpg', `${SITE}/`), 'https://mado.uz/uploads/a.jpg');
  });

  it('адреса localhost ведут на сайт, http меняется на https', () => {
    assert.equal(absoluteUrl('http://localhost:3000/uploads/a.jpg?v=2', SITE), 'https://mado.uz/uploads/a.jpg?v=2');
    assert.equal(absoluteUrl('http://mado.uz/uploads/a.jpg', SITE), 'https://mado.uz/uploads/a.jpg');
    assert.equal(absoluteUrl('https://cdn.example.com/x.jpg', SITE), 'https://cdn.example.com/x.jpg');
  });

  it('скрытое или пустое фото — null', () => {
    assert.equal(absoluteUrl('__hidden__/uploads/a.jpg', SITE), null);
    assert.equal(absoluteUrl('', SITE), null);
    assert.equal(absoluteUrl(null, SITE), null);
  });
});

describe('normalizeMenu', () => {
  const menu = normalizeMenu(RAW, SITE);

  it('только опубликованные блюда из существующих категорий', () => {
    assert.deepEqual(menu.dishes.map((d) => d.id), [100, 102, 104]);
  });

  it('категории без блюд и разделы без категорий скрыты', () => {
    assert.deepEqual(menu.categories.map((c) => c.id), [10, 12]);
    assert.deepEqual(menu.sections.map((s) => s.id), [1]);
  });

  it('цена — целое число, фото — полный адрес, отметки сохраняются', () => {
    const shurpa = menu.dishes[0];
    assert.equal(shurpa.price, 45000);
    assert.equal(shurpa.image, 'https://mado.uz/uploads/shurpa.jpg');
    assert.equal(shurpa.isNew, true);
    assert.equal(shurpa.isSpicy, true);
    assert.equal(menu.categories[0].image, 'https://mado.uz/uploads/soups.jpg');
    assert.equal(menu.categories[1].image, null);
  });

  it('пустой перевод заменяется русским текстом', () => {
    const shurpa = menu.dishes[0];
    assert.deepEqual(shurpa.name, { ru: 'Шурпа', uz: 'Sho‘rva', en: 'Shurpa', tr: 'Шурпа' });
    assert.equal(shurpa.desc.en, 'Суп из баранины');
    assert.deepEqual(menu.sections[0].title, { ru: 'Кухня', uz: 'Oshxona', en: 'Food', tr: 'Кухня' });
  });

  it('не падает на неожиданном ответе API', () => {
    assert.deepEqual(normalizeMenu({ sections: null, categories: {}, dishes: 'oops' }), {
      sections: [],
      categories: [],
      dishes: [],
    });
  });

  it('категории без раздела — отдельной группой в конце', () => {
    const groups = groupCategories(menu);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].section?.id, 1);
    assert.equal(groups[1].section, null);
    assert.deepEqual(groups[1].categories.map((c) => c.id), [12]);
  });
});

describe('разделы в адресе', () => {
  const menu = normalizeMenu(RAW, SITE);

  it('ключ — slug раздела, без раздела — other', () => {
    assert.deepEqual(groupCategories(menu).map(groupKey), ['food', 'other']);
  });

  it('находит раздел по ключу и раздел категории', () => {
    assert.equal(findGroup(menu, 'food')?.section?.id, 1);
    assert.equal(findGroup(menu, 'other')?.section, null);
    assert.equal(findGroup(menu, 'nope'), undefined);
    assert.equal(groupOfCategory(menu, 10)?.section?.id, 1);
    assert.equal(groupOfCategory(menu, 12)?.section, null);
    assert.equal(groupOfCategory(menu, 999), undefined);
  });
});

describe('popularDishes', () => {
  const menu = normalizeMenu(RAW, SITE);

  it('фирменные, потом новинки, потом остальные — без повторов', () => {
    assert.deepEqual(popularDishes(menu, 10).map((d) => d.id), [102, 100, 104]);
  });

  it('без отметок — по одному блюду из каждой категории в начале', () => {
    const plain = { ...menu, dishes: menu.dishes.map((d) => ({ ...d, isNew: false, isSignature: false })) };
    assert.deepEqual(popularDishes(plain, 10).map((d) => d.id), [100, 102, 104]);
  });

  it('не больше limit', () => {
    assert.equal(popularDishes(menu, 2).length, 2);
    assert.deepEqual(popularDishes(menu, 0), []);
  });
});

describe('relatedDishes', () => {
  const menu = normalizeMenu(RAW, SITE);
  const shurpa = menu.dishes[0];
  const ids = (seed: number, m = menu, dish = shurpa, limit = 10) =>
    relatedDishes(m, dish, limit, seed).map((d) => d.id);

  it('без самого блюда и без повторов, сначала тот же раздел', () => {
    for (const seed of [0, 0.1, 0.5, 0.9]) {
      assert.deepEqual(ids(seed), [104, 102]);
    }
  });

  it('одинаковый seed — одинаковая подборка, разные seed — разный порядок', () => {
    const big = { ...menu, dishes: Array.from({ length: 20 }, (_, i) => ({ ...shurpa, id: 1000 + i })) };
    const first = big.dishes[0];
    const a = ids(0.25, big, first, 6);
    assert.deepEqual(ids(0.25, big, first, 6), a);
    assert.equal(a.length, 6);
    assert.equal(new Set(a).size, 6);
    assert.ok(!a.includes(first.id));
    const orders = new Set([0.1, 0.3, 0.5, 0.7, 0.9].map((s) => ids(s, big, first, 6).join()));
    assert.ok(orders.size > 1);
  });

  it('не больше limit', () => {
    assert.deepEqual(ids(0.5, menu, shurpa, 0), []);
  });
});

describe('searchDishes', () => {
  const menu = normalizeMenu(RAW, SITE);

  it('ищет на любом языке без учёта регистра', () => {
    assert.deepEqual(searchDishes(menu, 'shurpa').map((d) => d.id), [100]);
    assert.deepEqual(searchDishes(menu, 'ЧИЗ').map((d) => d.id), [102]);
    assert.deepEqual(searchDishes(menu, 'баранин').map((d) => d.id), [100]);
  });

  it('пустой запрос — пустой список', () => {
    assert.deepEqual(searchDishes(menu, '   '), []);
  });
});

describe('язык', () => {
  it('?lang= из ссылки бота важнее остального', () => {
    assert.equal(pickLang({ query: 'TR', saved: 'uz', telegram: 'ru' }), 'tr');
    assert.equal(pickLang({ query: 'de', saved: 'uz', telegram: 'ru' }), 'uz');
    assert.equal(pickLang({ query: null, saved: null, telegram: 'en-US' }), 'en');
  });

  it('язык Telegram: свой, иначе русский или английский', () => {
    assert.equal(langFromTelegram('uz'), 'uz');
    assert.equal(langFromTelegram('kk'), 'ru');
    assert.equal(langFromTelegram('de'), 'en');
    assert.equal(langFromTelegram(undefined), 'ru');
  });

  it('число блюд на всех языках', () => {
    assert.equal(countLabel(1, 'ru'), '1 блюдо');
    assert.equal(countLabel(3, 'ru'), '3 блюда');
    assert.equal(countLabel(11, 'ru'), '11 блюд');
    assert.equal(countLabel(21, 'ru'), '21 блюдо');
    assert.equal(countLabel(1, 'en'), '1 dish');
    assert.equal(countLabel(5, 'en'), '5 dishes');
    assert.equal(countLabel(5, 'uz'), '5 ta taom');
    assert.equal(countLabel(5, 'tr'), '5 yemek');
  });
});

describe('parseId', () => {
  it('только целое число из адреса', () => {
    assert.equal(parseId('12'), 12);
    assert.equal(parseId('1a'), null);
    assert.equal(parseId(['1']), null);
    assert.equal(parseId(undefined), null);
  });
});
