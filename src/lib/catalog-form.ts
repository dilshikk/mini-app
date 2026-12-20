import {
  parseCategoryInput,
  parseProductDetails,
  parseStartValues,
  type CatalogError,
  type CustomCategory,
  type CustomProduct,
} from '@/lib/custom-catalog';

/** Поля форм товара и категории в админке (задача #6): строки ввода → тело запроса. Проверки — как на сервере. */

/** Целое из поля ввода; пробелы между разрядами допустимы. NaN — не число. */
export function toInt(raw: string): number {
  const s = raw.replace(/[\s\u00a0]/g, '');
  return /^\d{1,12}$/.test(s) ? Number(s) : Number.NaN;
}

export type ProductFormFields = {
  category: string;
  nameRu: string;
  nameUz: string;
  descRu: string;
  descUz: string;
  volume: string;
  packSize: string;
  price: string;
  stock: string;
  hidden: boolean;
};

export function productFieldsOf(p: CustomProduct | null, defaultCategory: string): ProductFormFields {
  return {
    category: p?.category ?? defaultCategory,
    nameRu: p?.name.ru ?? '',
    nameUz: p?.name.uz ?? '',
    descRu: p?.desc.ru ?? '',
    descUz: p?.desc.uz ?? '',
    volume: p?.volume ?? '',
    // Меню без учёта остатков: блюдо — одна штука, остаток не ограничивает показ
    packSize: p ? String(p.packSize) : '1',
    price: p ? String(p.price) : '',
    stock: p ? String(p.stock) : '9999',
    hidden: p?.hidden ?? false,
  };
}

/** Тело запроса. Цена и остаток — только при создании: потом их меняет обычная правка */
export function productInputOf(f: ProductFormFields, creating: boolean): Record<string, unknown> {
  return {
    category: f.category,
    name: { ru: f.nameRu, uz: f.nameUz },
    desc: { ru: f.descRu, uz: f.descUz },
    volume: f.volume,
    packSize: toInt(f.packSize),
    hidden: f.hidden,
    ...(creating ? { price: toInt(f.price), stock: toInt(f.stock) } : {}),
  };
}

/** Ошибка первого неверного поля; null — можно отправлять. */
export function checkProductForm(
  f: ProductFormFields,
  creating: boolean,
  knownCategory: (slug: string) => boolean,
): CatalogError | null {
  const input = productInputOf(f, creating);
  const details = parseProductDetails(input, knownCategory);
  if (!details.ok) return details.error;
  if (!creating) return null;
  const start = parseStartValues(input);
  return start.ok ? null : start.error;
}

export type CategoryFormFields = { titleRu: string; titleUz: string; hidden: boolean };

export const categoryFieldsOf = (c: Pick<CustomCategory, 'title' | 'hidden'> | null): CategoryFormFields => ({
  titleRu: c?.title.ru ?? '',
  titleUz: c?.title.uz ?? '',
  hidden: c?.hidden ?? false,
});

export const categoryInputOf = (f: CategoryFormFields) => ({ title: { ru: f.titleRu, uz: f.titleUz }, hidden: f.hidden });

export function checkCategoryForm(f: CategoryFormFields): CatalogError | null {
  const parsed = parseCategoryInput(categoryInputOf(f));
  return parsed.ok ? null : parsed.error;
}
