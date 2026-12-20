import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { backAction, historyKey, parentPath } from '@/lib/back-navigation';

describe('parentPath', () => {
  it('отбрасывает последний сегмент', () => {
    assert.equal(parentPath('/catalog/[slug]'), '/catalog');
    assert.equal(parentPath('/admin/support/[id]'), '/admin/support');
    assert.equal(parentPath('/profile/edit'), '/profile');
    assert.equal(parentPath('/cart'), '/');
  });

  it('ведёт к существующему экрану, если родителя-страницы нет', () => {
    assert.equal(parentPath('/product/[id]'), '/catalog');
    assert.equal(parentPath('/profile/orders/[code]'), '/profile');
    assert.equal(parentPath('/admin/orders/[code]'), '/admin');
  });

  it('с главной остаётся на главной', () => {
    assert.equal(parentPath('/'), '/');
  });

  it('игнорирует query и hash', () => {
    assert.equal(parentPath('/catalog/films?sort=price#top'), '/catalog');
  });
});

describe('backAction', () => {
  it('внутри сессии — шаг назад по истории', () => {
    assert.deepEqual(backAction('b', 'a', 2, '/cart'), { kind: 'history' });
  });

  it('на первой странице сессии — к родителю, даже если у вкладки есть внешняя история', () => {
    assert.deepEqual(backAction('a', 'a', 5, '/product/[id]'), { kind: 'replace', to: '/catalog' });
  });

  it('без ключей решает по длине истории', () => {
    assert.deepEqual(backAction(null, null, 3, '/cart'), { kind: 'history' });
    assert.deepEqual(backAction(null, null, 1, '/admin/support/[id]'), { kind: 'replace', to: '/admin/support' });
    assert.deepEqual(backAction('b', null, 1, '/cart'), { kind: 'replace', to: '/' });
  });
});

describe('historyKey', () => {
  it('берёт строковый key из history.state', () => {
    assert.equal(historyKey({ key: 'abc', url: '/' }), 'abc');
  });

  it('null для всего остального', () => {
    assert.equal(historyKey(null), null);
    assert.equal(historyKey(undefined), null);
    assert.equal(historyKey('key'), null);
    assert.equal(historyKey({ key: 42 }), null);
    assert.equal(historyKey({}), null);
  });
});
