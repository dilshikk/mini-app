import { useState } from 'react';

import { useLang } from '@/context/lang';
import { useCatalogSave } from '@/hooks/useCatalogSave';
import type { AdminCatalog, AdminCategory } from '@/lib/admin-types';
import { checkProductForm, productFieldsOf, productInputOf, type ProductFormFields } from '@/lib/catalog-form';
import { CATALOG_ERRORS, catalogText, type CatalogTextKey } from '@/lib/catalog-texts';
import { LIMITS, type CatalogError, type CustomProduct } from '@/lib/custom-catalog';

import CatalogCheckbox from './CatalogCheckbox';
import CatalogField from './CatalogField';
import FormButtons from './FormButtons';

type Props = {
  categories: AdminCategory[];
  /** Не указан — форма добавления нового товара */
  product?: CustomProduct;
  onDone: (catalog: AdminCatalog) => void;
  onCancel?: () => void;
};

/**
 * Своё блюдо: категория, название и описание на двух языках, объём или вес, видимость.
 * При добавлении — ещё цена; потом её меняет обычная правка (ProductEditor).
 */
export default function CustomProductForm({ categories, product, onDone, onCancel }: Props) {
  const { lang, t } = useLang();
  const creating = !product;
  const [fields, setFields] = useState<ProductFormFields>(() => productFieldsOf(product ?? null, categories[0]?.slug ?? ''));
  const [error, setError] = useState<CatalogError | null>(null);
  const { busy, send } = useCatalogSave(onDone);
  const tx = (key: CatalogTextKey) => catalogText(key, lang);

  const set = <K extends keyof ProductFormFields>(key: K, value: ProductFormFields[K]) =>
    setFields((f) => ({ ...f, [key]: value }));

  const submit = () => {
    const err = checkProductForm(fields, creating, (slug) => categories.some((c) => c.slug === slug));
    setError(err);
    if (err) return;
    void send('/api/admin/catalog-product', { id: product?.id ?? null, product: productInputOf(fields, creating) });
  };

  if (categories.length === 0) return <p className="text-sm text-cocoa-500">{tx('no_categories')}</p>;

  return (
    <div className="space-y-3">
      <p className="text-[13px] font-bold uppercase tracking-widest text-rust">{tx(creating ? 'new_product' : 'details')}</p>
      <label className="block">
        <span className="text-[12px] font-semibold text-cocoa-500">{tx('category')}</span>
        <select
          value={fields.category}
          onChange={(e) => set('category', e.target.value)}
          className={`mt-1 w-full cursor-pointer rounded-2xl border bg-cocoa-50 px-4 py-2.5 text-[15px] font-semibold outline-none focus:border-cocoa ${
            error === 'category' ? 'border-rust' : 'border-transparent'
          }`}
        >
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.title[lang]}
              {c.hidden ? ` (${tx('hidden')})` : ''}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <CatalogField label={tx('name_ru')} value={fields.nameRu} onChange={(v) => set('nameRu', v)} invalid={error === 'name'} maxLength={LIMITS.name} />
        <CatalogField label={tx('name_uz')} value={fields.nameUz} onChange={(v) => set('nameUz', v)} invalid={error === 'name'} maxLength={LIMITS.name} />
        <CatalogField label={tx('desc_ru')} value={fields.descRu} onChange={(v) => set('descRu', v)} invalid={error === 'desc'} maxLength={LIMITS.desc} multiline />
        <CatalogField label={tx('desc_uz')} value={fields.descUz} onChange={(v) => set('descUz', v)} invalid={error === 'desc'} maxLength={LIMITS.desc} multiline />
      </div>
      <p className="text-[12px] text-cocoa-500">{tx('text_hint')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <CatalogField
          label={tx('volume')}
          value={fields.volume}
          onChange={(v) => set('volume', v)}
          invalid={error === 'volume'}
          hint={tx('volume_hint')}
          maxLength={LIMITS.volume}
        />
      </div>
      {creating && (
        <>
          <CatalogField label={tx('start_price')} value={fields.price} onChange={(v) => set('price', v)} invalid={error === 'price'} numeric />
          <p className="text-[12px] text-cocoa-500">{tx('price_hint')}</p>
        </>
      )}
      <CatalogCheckbox label={tx('hidden_product')} checked={fields.hidden} onChange={(v) => set('hidden', v)} />
      {error && <p className="text-[13px] font-semibold text-rust">{tx(CATALOG_ERRORS[error])}</p>}
      <FormButtons
        busy={busy}
        submitLabel={creating ? tx('create') : t('save')}
        onSubmit={submit}
        cancelLabel={t('cancel')}
        onCancel={onCancel}
      />
    </div>
  );
}
