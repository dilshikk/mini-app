/** Расчёты для сжатия фото товара: без браузера, поэтому покрыты тестами. */

/** Больше этого файл с телефона даже не открываем: canvas на слабом телефоне может упасть. */
export const MAX_INPUT_FILE_BYTES = 25 * 1024 * 1024;
/** Цель для фото товара (задача #53): ~150 КБ. */
export const TARGET_PHOTO_BYTES = 150_000;
/** Сторона квадрата фото товара. */
export const PRODUCT_PHOTO_SIZE = 1080;

export type SquareCrop = { sx: number; sy: number; side: number };

/** Квадрат по центру исходника. null — у картинки нет размеров. */
export function squareCrop(width: number, height: number): SquareCrop | null {
  if (!(width > 0) || !(height > 0)) return null;
  const side = Math.min(width, height);
  return { sx: Math.floor((width - side) / 2), sy: Math.floor((height - side) / 2), side };
}

/** Размер файла в байтах по data URL (base64: 4 символа на 3 байта, минус «=» в конце). */
export function dataUrlBytes(dataUrl: string): number {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}
