import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  FAVORITES_LIMIT,
  favoriteDishes,
  parseFavorites,
  readCookie,
  serializeFavorites,
  toggleFavorite,
} from '@/lib/favorites';
import { normalizeMenu } from '@/lib/menu';

describe('избранное', () => {
  it('читает сохранённые id, отбрасывая мусор и повторы', () => {
    assert.deepEqual(parseFavorites('12.5.40'), [12, 5, 40]);
    assert.deepEqual(parseFavorites('12,5'), [12, 5]);
    assert.deepEqual(parseFavorites('7.x.7.-1.3'), [7, 3]);
    assert.deepEqual(parseFavorites(''), []);
    assert.deepEqual(parseFavorites(null), []);
  });

  it('сохраняет и читает обратно то же самое', () => {
    assert.deepEqual(parseFavorites(serializeFavorites([3, 1, 2])), [3, 1, 2]);
  });

  it('добавляет в начало и убирает повторным нажатием', () => {
    assert.deepEqual(toggleFavorite([1, 2], 3), [3, 1, 2]);
    assert.deepEqual(toggleFavorite([3, 1, 2], 1), [3, 2]);
  });

  it('не больше лимита', () => {
    const full = Array.from({ length: FAVORITES_LIMIT }, (_, i) => i + 1);
    const next = toggleFavorite(full, 9999);
    assert.equal(next.length, FAVORITES_LIMIT);
    assert.equal(next[0], 9999);
  });

  it('находит cookie по имени', () => {
    assert.equal(readCookie('a=1; mado-fav=4.5; b=2', 'mado-fav'), '4.5');
    assert.equal(readCookie('a=1', 'mado-fav'), null);
    assert.equal(readCookie('', 'mado-fav'), null);
  });

  it('блюда в порядке добавления, снятые с меню пропускаются', () => {
    const menu = normalizeMenu({
      sections: [],
      categories: [{ id: 1, label_ru: 'Супы' }],
      dishes: [
        { id: 10, category_id: 1, name_ru: 'Шурпа', price: 1, status: 'published' },
        { id: 11, category_id: 1, name_ru: 'Лагман', price: 1, status: 'published' },
      ],
    });
    assert.deepEqual(favoriteDishes(menu, [11, 999, 10]).map((d) => d.id), [11, 10]);
  });
});
