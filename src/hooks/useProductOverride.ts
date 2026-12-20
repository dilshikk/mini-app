import { useState } from 'react';

import { useLang } from '@/context/lang';
import { useToast } from '@/context/toast';
import { isAdminProductResponse, type AdminProduct } from '@/lib/admin-types';
import { postApi } from '@/lib/api-client';
import type { OverrideError, OverrideInput } from '@/lib/catalog-overrides';
import { fieldsChanged, fieldsOf, overrideFromFields, type ProductFields } from '@/lib/product-form';
import { haptic } from '@/lib/telegram';

/** Правка цены, старой цены и остатка: общая для карточки (телефон) и строки таблицы (компьютер). */
export function useProductOverride(product: AdminProduct, onSaved: (product: AdminProduct) => void) {
  const { t } = useLang();
  const toast = useToast();
  const current = product.override ?? product.base;
  const [fields, setFields] = useState<ProductFields>(() => fieldsOf(current));
  const [error, setError] = useState<OverrideError | null>(null);
  const [busy, setBusy] = useState(false);

  const setField = (key: keyof ProductFields, value: string) => setFields((f) => ({ ...f, [key]: value }));

  const send = async (override: OverrideInput | null) => {
    setBusy(true);
    const result = await postApi('/api/admin/product', { productId: product.id, override }, isAdminProductResponse);
    setBusy(false);
    if (result.status === 'ok') {
      haptic();
      toast(t('saved'), 'success');
      onSaved(result.data.product);
    } else {
      toast(t('error_generic'), 'error');
    }
  };

  /** Проверяет поля и сохраняет. Возвращает ошибку проверки; null — запрос отправлен. */
  const save = (): OverrideError | null => {
    const result = overrideFromFields(fields);
    setError(result.ok ? null : result.error);
    if (!result.ok) return result.error;
    void send(result.input);
    return null;
  };

  /** «Как в каталоге»: удалить правку */
  const reset = () => void send(null);

  return { fields, setField, error, busy, save, reset, changed: fieldsChanged(fields, current) };
}
