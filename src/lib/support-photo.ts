/** Фото в чате поддержки: проверка загрузки и разбор ответов Telegram. Без браузера и сети. */

/** Не больше 2,5 МБ после декодирования: base64 с запасом влезает в лимит тела запроса Vercel (4,5 МБ). */
export const MAX_PHOTO_BYTES = 2_500_000;
/** Не больше PHOTO_RATE_LIMIT фото за окно лимита сообщений: фото тяжелее текста. */
export const PHOTO_RATE_LIMIT = 5;

export type PhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';
export type PhotoUpload = { mime: PhotoMime; bytes: Uint8Array };

const MIMES: Record<string, PhotoMime> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const DATA_URL = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
// Длина base64 для MAX_PHOTO_BYTES плюс префикс: длиннее не разбираем вовсе
const MAX_DATA_URL_LENGTH = Math.ceil(MAX_PHOTO_BYTES / 3) * 4 + 64;

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((b, i) => bytes[offset + i] === b);

/** Содержимое совпадает с заявленным типом: под видом картинки другой файл не прислать. */
function matchesMime(bytes: Uint8Array, mime: PhotoMime): boolean {
  switch (mime) {
    case 'image/jpeg':
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case 'image/png':
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/webp':
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
  }
}

/**
 * data:image/(jpeg|png|webp);base64,… из запроса → байты.
 * null — не строка, другой формат, пусто, больше MAX_PHOTO_BYTES или содержимое не совпадает с типом.
 */
export function parsePhotoDataUrl(raw: unknown): PhotoUpload | null {
  if (typeof raw !== 'string' || raw.length > MAX_DATA_URL_LENGTH) return null;
  const match = DATA_URL.exec(raw);
  const mime = match ? MIMES[match[1]] : undefined;
  if (!match || !mime) return null;
  const bytes = new Uint8Array(Buffer.from(match[2], 'base64'));
  if (bytes.length === 0 || bytes.length > MAX_PHOTO_BYTES || !matchesMime(bytes, mime)) return null;
  return { mime, bytes };
}

/** Тип файла по пути из getFile: файловый сервер Telegram отдаёт application/octet-stream. */
export function photoMimeFromPath(filePath: string): PhotoMime {
  const ext = filePath.split('.').pop()?.toLowerCase();
  return ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
}

/** file_id самой большой копии: Telegram присылает размеры фото по возрастанию. null — фото нет. */
export function largestPhotoId(sizes: unknown): string | null {
  if (!Array.isArray(sizes)) return null;
  for (let i = sizes.length - 1; i >= 0; i--) {
    const size: unknown = sizes[i];
    if (typeof size === 'object' && size !== null && 'file_id' in size && typeof size.file_id === 'string' && size.file_id) {
      return size.file_id;
    }
  }
  return null;
}
