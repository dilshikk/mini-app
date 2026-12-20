import { useState } from 'react';

import { useLang } from '@/context/lang';
import { useToast } from '@/context/toast';
import { isAdminProductResponse, type AdminProduct, type AdminProductText } from '@/lib/admin-types';
import { postApi } from '@/lib/api-client';
import { CATALOG_ERRORS, catalogText } from '@/lib/catalog-texts';
import { LIMITS, type CatalogError } from '@/lib/custom-catalog';
import { parseTextInput, type TextInput } from '@/lib/product-texts';
import { haptic } from '@/lib/telegram';

import CatalogField from './CatalogField';
import FormButtons from './FormButtons';

type Props = { productId: string; text: AdminProductText; onSaved: (product: AdminProduct) => void };

type Fields = { nameRu: string; nameUz: string; descRu: string; descUz: string };

const fieldsOf = (t: TextInput): Fields => ({ nameRu: t.name.ru, nameUz: t.name.uz, descRu: t.desc.ru, descUz: t.desc.uz });

const inputOf = (f: Fields) => ({ name: { ru: f.nameRu, uz: f.nameUz }, desc: { ru: f.descRu, uz: f.descUz } });

/**
 * Название и описание товара из src/data/catalog.ts без деплоя (миграция 020).
 * «Как в каталоге» возвращает текст из кода. Проверки те же, что на сервере (parseTextInput).
 */
export default function ProductTextForm({ productId, text, onSaved }: Props) {
  const { lang, t } = useLang();
  const toast = useToast();
  const [fields, setFields] = useState<Fields>(() => fieldsOf(text.override ?? text.base));
  const [error, setError] = useState<CatalogError | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof Fields, value: string) => setFields((f) => ({ ...f, [key]: value }));

  const send = async (body: ReturnType<typeof inputOf> | null) => {
    setBusy(true);
    const result = await postApi('/api/admin/product-text', { productId, text: body }, isAdminProductResponse);
    setBusy(false);
    if (result.status !== 'ok') {
      toast(t('error_generic'), 'error');
      return;
    }
    haptic();
    toast(t('saved'), 'success');
    onSaved(result.data.product);
  };

  const submit = () => {
    const parsed = parseTextInput(inputOf(fields));
    setError(parsed.ok ? null : parsed.error);
    if (parsed.ok) void send(inputOf(fields));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <p className="text-[13px] font-bold uppercase tracking-widest text-rust">{catalogText('details', lang)}</p>
        {text.override && (
          <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold text-cocoa">
            {catalogText('text_edited', lang)}
          </span>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <CatalogField label={catalogText('name_ru', lang)} value={fields.nameRu} onChange={(v) => set('nameRu', v)} invalid={error === 'name'} maxLength={LIMITS.name} />
        <CatalogField label={catalogText('name_uz', lang)} value={fields.nameUz} onChange={(v) => set('nameUz', v)} invalid={error === 'name'} maxLength={LIMITS.name} />
        <CatalogField label={catalogText('desc_ru', lang)} value={fields.descRu} onChange={(v) => set('descRu', v)} invalid={error === 'desc'} maxLength={LIMITS.desc} multiline />
        <CatalogField label={catalogText('desc_uz', lang)} value={fields.descUz} onChange={(v) => set('descUz', v)} invalid={error === 'desc'} maxLength={LIMITS.desc} multiline />
      </div>
      <p className="text-[12px] text-cocoa-500">{catalogText('text_hint', lang)}</p>
      {error && <p className="text-[13px] font-semibold text-rust">{catalogText(CATALOG_ERRORS[error], lang)}</p>}
      <FormButtons
        busy={busy}
        submitLabel={t('save')}
        onSubmit={submit}
        cancelLabel={text.override ? t('reset') : undefined}
        onCancel={text.override ? () => void send(null) : undefined}
      />
    </div>
  );
}
