import { useState } from 'react';

import { useLang } from '@/context/lang';
import { useToast } from '@/context/toast';
import { isAdminCatalog, type AdminCatalog } from '@/lib/admin-types';
import { postApi } from '@/lib/api-client';
import { haptic } from '@/lib/telegram';

/**
 * Сохранение своего товара или категории (задача #6). Ответ API — весь список товаров админки:
 * onDone заменяет им список на странице. Возвращает true, если сохранено.
 */
export function useCatalogSave(onDone: (catalog: AdminCatalog) => void) {
  const { t } = useLang();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const send = async (path: string, body: Record<string, unknown>): Promise<boolean> => {
    setBusy(true);
    const result = await postApi(path, body, isAdminCatalog);
    setBusy(false);
    if (result.status !== 'ok') {
      toast(t('error_generic'), 'error');
      return false;
    }
    haptic();
    toast(t('saved'), 'success');
    onDone(result.data);
    return true;
  };

  return { busy, send };
}
