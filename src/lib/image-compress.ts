/** Сжатие фото на телефоне перед отправкой. Только в браузере (canvas). */

import { dataUrlBytes, MAX_INPUT_FILE_BYTES, PRODUCT_PHOTO_SIZE, squareCrop, TARGET_PHOTO_BYTES } from '@/lib/photo-crop';
import { MAX_PHOTO_BYTES } from '@/lib/support-photo';

/** Сначала крупно и качественно; если не влезает в лимит — мельче и сильнее сжато. */
const STEPS: ReadonlyArray<{ side: number; quality: number }> = [
  { side: 1600, quality: 0.78 },
  { side: 1280, quality: 0.7 },
  { side: 960, quality: 0.6 },
];
/** ~1,5 МБ файла в base64: с запасом меньше лимита сервера (MAX_PHOTO_BYTES = 2,5 МБ). */
const MAX_DATA_URL_LENGTH = 2_000_000;

function loadImage(file: File): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Картинка из галереи или камеры → data:image/jpeg;base64,… (длинная сторона до 1600 px).
 * null — файл не картинка, браузер не смог её открыть или она не сжимается до лимита.
 */
export async function compressPhoto(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  const img = await loadImage(file);
  if (!img || img.naturalWidth === 0 || img.naturalHeight === 0) return null;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  for (const { side, quality } of STEPS) {
    const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    // Прозрачный PNG в JPEG стал бы чёрным — подкладываем белый фон
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl;
  }
  return null;
}

// ---------- Фото товара (задача #53) ----------

export type ProductPhotoCompressResult = { ok: true; dataUrl: string } | { ok: false; reason: 'not-image' | 'too-large' };

/** Сначала максимум качества, затем сильнее сжато и мельче — пока не уложимся в ~150 КБ. */
const PRODUCT_STEPS: ReadonlyArray<{ side: number; quality: number }> = [
  { side: PRODUCT_PHOTO_SIZE, quality: 0.82 },
  { side: PRODUCT_PHOTO_SIZE, quality: 0.72 },
  { side: 900, quality: 0.68 },
  { side: 720, quality: 0.62 },
];

/** WebP, если браузер умеет (старый Safari вместо него отдаёт PNG), иначе JPEG. */
function encode(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL('image/webp', quality);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality);
}

/**
 * Фото товара: квадрат по центру, до 1080×1080, WebP/JPEG, цель ~150 КБ.
 * Если цель недостижима — самый маленький вариант, который пропустит сервер (до 2,5 МБ).
 */
export async function compressProductPhoto(file: File): Promise<ProductPhotoCompressResult> {
  if (!file.type.startsWith('image/')) return { ok: false, reason: 'not-image' };
  if (file.size > MAX_INPUT_FILE_BYTES) return { ok: false, reason: 'too-large' };
  const img = await loadImage(file);
  const crop = img ? squareCrop(img.naturalWidth, img.naturalHeight) : null;
  if (!img || !crop) return { ok: false, reason: 'not-image' };
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return { ok: false, reason: 'not-image' };

  let best: { dataUrl: string; bytes: number } | null = null;
  for (const { side, quality } of PRODUCT_STEPS) {
    const size = Math.max(1, Math.min(side, crop.side));
    canvas.width = size;
    canvas.height = size;
    // Прозрачный PNG в JPEG стал бы чёрным — подкладываем белый фон
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, crop.sx, crop.sy, crop.side, crop.side, 0, 0, size, size);
    const dataUrl = encode(canvas, quality);
    const bytes = dataUrlBytes(dataUrl);
    if (bytes <= TARGET_PHOTO_BYTES) return { ok: true, dataUrl };
    if (bytes <= MAX_PHOTO_BYTES && (!best || bytes < best.bytes)) best = { dataUrl, bytes };
  }
  return best ? { ok: true, dataUrl: best.dataUrl } : { ok: false, reason: 'too-large' };
}
