import { useState } from 'react';

import { useLang } from '@/context/lang';
import { useCatalogSave } from '@/hooks/useCatalogSave';
import type { AdminCatalog, AdminCategory } from '@/lib/admin-types';
import { categoryFieldsOf, categoryInputOf, checkCategoryForm, type CategoryFormFields } from '@/lib/catalog-form';
import { CATALOG_ERRORS, catalogText } from '@/lib/catalog-texts';
import { LIMITS, type CatalogError } from '@/lib/custom-catalog';

import CatalogCheckbox from './CatalogCheckbox';
import CatalogField from './CatalogField';
import FormButtons from './FormButtons';

type Props = {
  /** Не указана — форма новой категории */
  category?: AdminCategory;
  onDone: (catalog: AdminCatalog) => void;
  onCancel?: () => void;
};

/** Своя категория (задача #6): название на двух языках и «Скрыть». Удаления нет — только скрыть. */
export default function CustomCategoryForm({ category, onDone, onCancel }: Props) {
  const { lang, t } = useLang();
  const creating = !category;
  const [fields, setFields] = useState<CategoryFormFields>(() => categoryFieldsOf(category ?? null));
  const [error, setError] = useState<CatalogError | null>(null);
  const { busy, send } = useCatalogSave(onDone);

  const set = <K extends keyof CategoryFormFields>(key: K, value: CategoryFormFields[K]) =>
    setFields((f) => ({ ...f, [key]: value }));

  const submit = () => {
    const err = checkCategoryForm(fields);
    setError(err);
    if (err) return;
    void send('/api/admin/catalog-category', { slug: category?.slug ?? null, category: categoryInputOf(fields) });
  };

  return (
    <div className="space-y-3">
      {creating && (
        <p className="text-[13px] font-bold uppercase tracking-widest text-rust">{catalogText('new_category', lang)}</p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <CatalogField
          label={catalogText('title_ru', lang)}
          value={fields.titleRu}
          onChange={(v) => set('titleRu', v)}
          invalid={error === 'title'}
          maxLength={LIMITS.title}
        />
        <CatalogField
          label={catalogText('title_uz', lang)}
          value={fields.titleUz}
          onChange={(v) => set('titleUz', v)}
          invalid={error === 'title'}
          maxLength={LIMITS.title}
        />
      </div>
      <p className="text-[12px] text-cocoa-500">{catalogText('text_hint', lang)}</p>
      <CatalogCheckbox label={catalogText('hidden_category', lang)} checked={fields.hidden} onChange={(v) => set('hidden', v)} />
      {error && <p className="text-[13px] font-semibold text-rust">{catalogText(CATALOG_ERRORS[error], lang)}</p>}
      <FormButtons
        busy={busy}
        submitLabel={creating ? catalogText('create', lang) : t('save')}
        onSubmit={submit}
        cancelLabel={t('cancel')}
        onCancel={onCancel}
      />
    </div>
  );
}
