import { useLang } from '@/context/lang';
import { useProductOverride } from '@/hooks/useProductOverride';
import type { AdminProduct } from '@/lib/admin-types';
import { OVERRIDE_ERRORS } from '@/lib/product-form';

type Props = { product: AdminProduct; onSaved: (product: AdminProduct) => void };

/** Цена и старая цена блюда (вид для телефона). Проверки те же, что на сервере. */
export default function ProductEditor({ product, onSaved }: Props) {
  const { t } = useLang();
  const { fields, setField, error, busy, save, reset } = useProductOverride(product, onSaved);

  return (
    <div className="space-y-3 border-t border-cocoa-100 pt-3">
      <Field label={t('price')} value={fields.price} onChange={(v) => setField('price', v)} invalid={error === 'price'} />
      <Field
        label={t('old_price')}
        value={fields.oldPrice}
        onChange={(v) => setField('oldPrice', v)}
        invalid={error === 'old_price'}
        hint={t('old_price_hint')}
      />
      {error && <p className="text-[13px] font-semibold text-rust">{t(OVERRIDE_ERRORS[error])}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => save()}
          className="flex-1 rounded-2xl bg-cocoa py-3 text-sm font-semibold text-white shadow-pop transition active:scale-[0.98] disabled:opacity-60"
        >
          {t('save')}
        </button>
        {product.override && (
          <button
            type="button"
            disabled={busy}
            onClick={reset}
            className="rounded-2xl bg-cocoa-100 px-4 py-3 text-sm font-semibold text-cocoa-700 disabled:opacity-60"
          >
            {t('reset')}
          </button>
        )}
      </div>
    </div>
  );
}

type FieldProps = { label: string; value: string; onChange: (v: string) => void; invalid: boolean; hint?: string };

function Field({ label, value, onChange, invalid, hint }: FieldProps) {
  return (
    <label className="block">
      <span className="text-[12px] font-semibold text-cocoa-500">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`mt-1 w-full rounded-2xl border bg-cocoa-50 px-4 py-2.5 text-[15px] font-semibold outline-none focus:border-cocoa ${
          invalid ? 'border-rust' : 'border-transparent'
        }`}
      />
      {hint && <span className="block pt-1 text-[12px] text-cocoa-500">{hint}</span>}
    </label>
  );
}
