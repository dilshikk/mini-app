import { validateOverride, type OverrideError, type OverrideInput } from '@/lib/catalog-overrides';
import type { TKey } from '@/lib/i18n';

/**
 * Поля цены, старой цены и остатка товара: карточка на телефоне (ProductEditor)
 * и правка прямо в строке таблицы на компьютере (AdminProductTable). Без React и сервера.
 */
export type ProductFields = { price: string; oldPrice: string; stock: string };

export const OVERRIDE_ERRORS: Record<OverrideError, TKey> = {
  price: 'err_price',
  old_price: 'err_old_price',
  stock: 'err_stock_value',
};

const toField = (n: number | null) => (n === null ? '' : String(n));

export const fieldsOf = (o: OverrideInput): ProductFields => ({
  price: toField(o.price),
  oldPrice: toField(o.oldPrice),
  stock: toField(o.stock),
});

/** Пустое поле — null, иначе число (NaN для мусора: его отклонит проверка). Пробелы между разрядами допустимы. */
export function parseField(s: string): number | null {
  const cleaned = s.replace(/\s/g, '');
  return cleaned === '' ? null : Number(cleaned);
}

export type FieldsResult = { ok: true; input: OverrideInput } | { ok: false; error: OverrideError };

/** Поля формы → правка товара. Проверки те же, что на сервере (validateOverride). */
export function overrideFromFields(f: ProductFields): FieldsResult {
  const input: OverrideInput = {
    price: parseField(f.price) ?? Number.NaN,
    oldPrice: parseField(f.oldPrice),
    stock: parseField(f.stock) ?? Number.NaN,
  };
  const error = validateOverride(input);
  return error ? { ok: false, error } : { ok: true, input };
}

/** Изменил ли админ значения. Сравниваются числа: «190 000» и «190000» — одно и то же. */
export const fieldsChanged = (f: ProductFields, current: OverrideInput): boolean =>
  parseField(f.price) !== current.price ||
  parseField(f.oldPrice) !== current.oldPrice ||
  parseField(f.stock) !== current.stock;
