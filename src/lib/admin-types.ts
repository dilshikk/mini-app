import type { OverrideInput } from '@/lib/catalog-overrides';
import type { CustomCatalog, CustomProduct } from '@/lib/custom-catalog';
import type { L10n } from '@/lib/i18n';
import type { ProductPhoto } from '@/lib/product-photos';
import type { TextInput } from '@/lib/product-texts';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Типы админки: общие для API и страниц. */

/** Название и описание товара из кода: как в catalog.ts и правка из админки (null — текст из кода) */
export type AdminProductText = { base: TextInput; override: TextInput | null };

export type AdminProduct = {
  id: string;
  category: string;
  name: L10n;
  packSize: number;
  /** Значения из кода */
  base: OverrideInput;
  /** Правка из админки; null — действует каталог */
  override: OverrideInput | null;
  /** Фото из админки (задача #53); null — магазин показывает иллюстрацию */
  photo: ProductPhoto | null;
  /** Только у товаров, добавленных в админке (задача #6): название, описание, фасовка, видимость */
  custom?: CustomProduct;
  /** Только у товаров из src/data/catalog.ts: название и описание без деплоя (миграция 020) */
  text?: AdminProductText;
};

/** Категория в админке: из кода (custom: false) или своя (задача #6), в том числе скрытая */
export type AdminCategory = { slug: string; title: L10n; custom: boolean; hidden: boolean };

/** Ответ API товаров админки */
export type AdminCatalog = {
  products: AdminProduct[];
  categories: AdminCategory[];
  custom: CustomCatalog;
};

/** Товары одной категории каталога: заголовок группы в списке и в таблице */
export type ProductSection = { slug: string; title: string; products: AdminProduct[] };

export const isAdminProductList = (d: unknown): d is { products: AdminProduct[] } =>
  isObj(d) && Array.isArray(d.products);

export const isAdminCatalog = (d: unknown): d is AdminCatalog =>
  isObj(d) &&
  Array.isArray(d.products) &&
  Array.isArray(d.categories) &&
  isObj(d.custom) &&
  Array.isArray(d.custom.categories) &&
  Array.isArray(d.custom.products);

export const isAdminProductResponse = (d: unknown): d is { product: AdminProduct } => isObj(d) && isObj(d.product);
