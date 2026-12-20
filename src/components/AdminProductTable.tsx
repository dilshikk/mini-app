import { Camera, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';

import { useLang } from '@/context/lang';
import { useToast } from '@/context/toast';
import { useProductOverride } from '@/hooks/useProductOverride';
import { adminTableText } from '@/lib/admin-table-texts';
import type { AdminProduct, ProductSection } from '@/lib/admin-types';
import { formatNumber } from '@/lib/format';
import { OVERRIDE_ERRORS, type ProductFields } from '@/lib/product-form';
import type { ProductPhoto } from '@/lib/product-photos';

import AdminProductThumb from './AdminProductThumb';
import CatalogBadges from './CatalogBadges';
import ProductPhotoPanel from './ProductPhotoPanel';

const TH = 'px-3 py-3 font-bold first:pl-5 last:pr-5';
const TD = 'px-3 py-2.5 align-top first:pl-5 last:pr-5';
const COLS = 5;

type Props = {
  sections: ProductSection[];
  /** Товар с открытым блоком фото */
  open: string | null;
  onToggle: (productId: string) => void;
  onSaved: (product: AdminProduct) => void;
  onPhoto: (productId: string, photo: ProductPhoto | null) => void;
  /** Дополнительный блок под фото: название и описание */
  details?: (product: AdminProduct) => ReactNode;
};

/**
 * Блюда таблицей на компьютере: фото, название, цена, старая цена.
 * Цены правятся прямо в строке (Enter — сохранить), клик по фото открывает загрузку фото.
 */
export default function AdminProductTable({ sections, open, onToggle, onSaved, onPhoto, details }: Props) {
  const { t, lang } = useLang();
  return (
    <div className="overflow-x-auto rounded-3xl bg-white shadow-card">
      <table className="w-full text-left text-[13px]">
        <thead className="text-[11px] uppercase tracking-wider text-cocoa-500">
          <tr>
            <th scope="col" className={`${TH} w-20`}>
              {t('photo')}
            </th>
            <th scope="col" className={TH}>
              {adminTableText('col_product', lang)}
            </th>
            <th scope="col" className={`${TH} w-40`}>
              {t('price')}
            </th>
            <th scope="col" className={`${TH} w-40`} title={t('old_price_hint')}>
              {t('old_price')}
            </th>
            <th scope="col" className={`${TH} w-56`}>
              <span className="sr-only">{t('save')}</span>
            </th>
          </tr>
        </thead>
        {sections.map((section) => (
          <tbody key={section.slug}>
            <tr className="border-t border-cocoa-100 bg-cocoa-50/70">
              <th
                colSpan={COLS}
                scope="colgroup"
                className="px-5 py-2 text-[11px] font-bold uppercase tracking-widest text-rust"
              >
                {section.title}
              </th>
            </tr>
            {section.products.map((p) => (
              // key с правкой: после сохранения строка заново берёт значения с сервера
              <ProductTableRow
                key={`${p.id}:${JSON.stringify(p.override)}`}
                product={p}
                open={open === p.id}
                onToggle={() => onToggle(p.id)}
                onSaved={onSaved}
                onPhoto={(photo) => onPhoto(p.id, photo)}
                details={open === p.id ? details?.(p) : null}
              />
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

type RowProps = {
  product: AdminProduct;
  open: boolean;
  onToggle: () => void;
  onSaved: (product: AdminProduct) => void;
  onPhoto: (photo: ProductPhoto | null) => void;
  details: ReactNode;
};

function ProductTableRow({ product, open, onToggle, onSaved, onPhoto, details }: RowProps) {
  const { t, lang } = useLang();
  const toast = useToast();
  const form = useProductOverride(product, onSaved);
  const name = product.name[lang];

  const save = () => {
    const error = form.save();
    if (error) toast(t(OVERRIDE_ERRORS[error]), 'error');
  };

  const cell = (key: keyof ProductFields, label: string, invalid: boolean) => (
    <td className={TD}>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`${name}: ${label}`}
        aria-invalid={invalid}
        value={form.fields[key]}
        disabled={form.busy}
        onChange={(e) => form.setField(key, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
        }}
        className={`w-full min-w-[96px] rounded-xl border bg-cocoa-50 px-3 py-2 text-right text-[14px] font-semibold tabular-nums outline-none transition focus:border-cocoa focus:bg-white disabled:opacity-60 ${
          invalid ? 'border-rust' : 'border-transparent'
        }`}
      />
    </td>
  );

  return (
    <>
      <tr className="border-t border-cocoa-100">
        <td className={TD}>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-label={`${t('product_photo')}: ${name}`}
            title={t('product_photo')}
            className="relative block cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-cocoa"
          >
            <AdminProductThumb
              productId={product.id}
              photo={product.photo}
              alt={name}
              className="h-12 w-12 rounded-xl"
              iconClassName="h-6 w-6"
            />
            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-card">
              <Camera className="h-3 w-3 text-cocoa-600" />
            </span>
          </button>
        </td>
        <td className={TD}>
          <p className="font-semibold leading-snug">{name}</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[12px] text-cocoa-500">
            {product.packSize > 1 && (
              <span>
                {t('in_pack')}: {formatNumber(product.packSize)} {t('pcs')}
              </span>
            )}
            {product.override && (
              <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold text-cocoa">{t('edited')}</span>
            )}
            <CatalogBadges product={product} />
          </p>
        </td>
        {cell('price', t('price'), form.error === 'price')}
        {cell('oldPrice', t('old_price'), form.error === 'old_price')}
        <td className={TD}>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={form.busy || !form.changed}
              onClick={save}
              className="flex min-w-[96px] cursor-pointer items-center justify-center rounded-xl bg-cocoa px-3 py-2 text-[13px] font-semibold text-white shadow-pop transition disabled:cursor-default disabled:opacity-40 disabled:shadow-none"
            >
              {form.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : t('save')}
            </button>
            {product.override && (
              <button
                type="button"
                disabled={form.busy}
                onClick={form.reset}
                className="cursor-pointer whitespace-nowrap rounded-xl bg-cocoa-100 px-3 py-2 text-[13px] font-semibold text-cocoa-700 disabled:opacity-60"
              >
                {t('reset')}
              </button>
            )}
          </div>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={COLS} className="px-5 pb-4">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
              <ProductPhotoPanel product={product} onChange={onPhoto} />
              {details && <div className="rounded-2xl bg-cocoa-50/60 p-4">{details}</div>}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
