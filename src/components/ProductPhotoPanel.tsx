import { Camera, Loader2, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';

import { useLang } from '@/context/lang';
import { useToast } from '@/context/toast';
import { requestPhotoDelete, requestPhotoUpload, type PhotoRequestFailure } from '@/lib/admin-photo-client';
import type { AdminProduct } from '@/lib/admin-types';
import type { TKey } from '@/lib/i18n';
import { compressProductPhoto } from '@/lib/image-compress';
import type { ProductPhoto } from '@/lib/product-photos';
import { haptic, showTelegramConfirm } from '@/lib/telegram';

import AdminProductThumb from './AdminProductThumb';

const ERRORS: Record<PhotoRequestFailure | 'not-image', TKey> = {
  'not-image': 'err_photo_not_image',
  invalid: 'err_photo_not_image',
  'too-large': 'err_photo_too_large',
  network: 'err_network',
  'not-configured': 'err_photos_not_configured',
  forbidden: 'admin_forbidden',
  error: 'error_generic',
};

type Props = { product: AdminProduct; onChange: (photo: ProductPhoto | null) => void };

/** Блок «Фото товара»: загрузить, заменить, удалить (задача #53). */
export default function ProductPhotoPanel({ product, onChange }: Props) {
  const { lang, t } = useLang();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const hasPhoto = product.photo !== null;

  const fail = (reason: keyof typeof ERRORS) => toast(t(ERRORS[reason]), 'error');

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Тот же файл можно выбрать снова
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    const compressed = await compressProductPhoto(file);
    if (!compressed.ok) {
      setBusy(false);
      fail(compressed.reason);
      return;
    }
    const result = await requestPhotoUpload(product.id, compressed.dataUrl);
    setBusy(false);
    if (result.status !== 'ok') return fail(result.status);
    haptic();
    toast(t('photo_saved'), 'success');
    onChange(result.photo);
  };

  const remove = async () => {
    setConfirming(false);
    setBusy(true);
    const result = await requestPhotoDelete(product.id);
    setBusy(false);
    if (result.status !== 'ok') return fail(result.status);
    haptic();
    toast(t('photo_deleted'), 'success');
    onChange(null);
  };

  const askRemove = () => {
    const native = showTelegramConfirm(t('delete_photo_confirm'), (ok) => {
      if (ok) void remove();
    });
    if (!native) setConfirming(true);
  };

  return (
    <div className="space-y-3 border-t border-cocoa-100 pt-3">
      <p className="text-[12px] font-semibold text-cocoa-500">{t('product_photo')}</p>
      <div className="flex items-center gap-3">
        <div className="relative h-24 w-24 shrink-0">
          <AdminProductThumb
            productId={product.id}
            photo={product.photo}
            alt={product.name[lang]}
            className="h-24 w-24 rounded-2xl"
            iconClassName="h-10 w-10"
          />
          {busy && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/70">
              <Loader2 className="h-6 w-6 animate-spin text-cocoa" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input ref={fileRef} type="file" accept="image/*" onChange={(e) => void pick(e)} className="hidden" />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cocoa py-2.5 text-sm font-semibold text-white shadow-pop transition active:scale-[0.98] disabled:opacity-60"
          >
            <Camera className="h-4 w-4" />
            {t(hasPhoto ? 'replace_photo' : 'upload_photo')}
          </button>
          {hasPhoto && !confirming && (
            <button
              type="button"
              disabled={busy}
              onClick={askRemove}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cocoa-100 py-2.5 text-sm font-semibold text-cocoa-700 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              {t('delete_photo')}
            </button>
          )}
        </div>
      </div>

      {/* Своё подтверждение — только вне Telegram или в старом клиенте без showConfirm */}
      {confirming && (
        <div className="space-y-2 rounded-2xl bg-sand p-3">
          <p className="text-[13px] font-semibold text-cocoa">{t('delete_photo_confirm')}</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void remove()}
              className="flex-1 rounded-2xl bg-rust py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {t('delete_photo')}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="flex-1 rounded-2xl bg-white py-2.5 text-sm font-semibold text-cocoa-700"
            >
              {t('cancel')}
            </button>
          </div>
        </div>
      )}

      <p className="text-[12px] text-cocoa-500">{t('photo_hint')}</p>
    </div>
  );
}
