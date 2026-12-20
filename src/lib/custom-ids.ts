/**
 * Адреса своих товаров и категорий из админки (задача #6). Модуль без зависимостей:
 * его импортируют все модули каталога, и так не появляется циклических импортов.
 * Формат не пересекается с id товаров из кода («matte-700», «container-sushi»).
 */
export const CUSTOM_PRODUCT_ID_RE = /^c-[a-z0-9]{6,12}$/;
export const CUSTOM_CATEGORY_SLUG_RE = /^cat-[a-z0-9]{6,12}$/;

export const isCustomProductId = (id: unknown): id is string =>
  typeof id === 'string' && CUSTOM_PRODUCT_ID_RE.test(id);

export const isCustomCategorySlug = (slug: unknown): slug is string =>
  typeof slug === 'string' && CUSTOM_CATEGORY_SLUG_RE.test(slug);

const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
const ID_LENGTH = 8;

const defaultRandom = (size: number): ArrayLike<number> => globalThis.crypto.getRandomValues(new Uint8Array(size));

/** Новый id: «c-xxxxxxxx» для товара, «cat-xxxxxxxx» для категории. Совпадение ловит PRIMARY KEY. */
export function newCustomId(prefix: 'c' | 'cat', random: (size: number) => ArrayLike<number> = defaultRandom): string {
  return `${prefix}-${Array.from(random(ID_LENGTH), (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('')}`;
}
