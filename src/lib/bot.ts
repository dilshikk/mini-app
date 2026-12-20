/** Отправка сообщений через Telegram Bot API. Только для сервера: нужен BOT_TOKEN. */

import { largestPhotoId, photoMimeFromPath, type PhotoMime, type PhotoUpload } from '@/lib/support-photo';

export type Fetch = typeof fetch;

const API = 'https://api.telegram.org';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Ответ Bot API подробно: status 0 — сеть; retryAfter — секунды из parameters.retry_after (при 429).
 * Нужен рассылке (#77), чтобы отличить «подождать» (429) от «заблокировал бота» (403).
 */
export type BotResult = { ok: true } | { ok: false; status: number; retryAfter: number | null };

async function retryAfterOf(res: Response): Promise<number | null> {
  try {
    const data: unknown = await res.json();
    const params = isObj(data) ? data.parameters : undefined;
    const value = isObj(params) ? params.retry_after : undefined;
    return typeof value === 'number' && value >= 0 ? value : null;
  } catch {
    return null;
  }
}

/** Любой метод Bot API с подробным ответом. Не бросает исключений. */
export async function callBotResult(
  token: string,
  method: string,
  body: Record<string, unknown>,
  fetchImpl: Fetch = fetch,
): Promise<BotResult> {
  try {
    const res = await fetchImpl(`${API}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) return { ok: true };
    return { ok: false, status: res.status, retryAfter: await retryAfterOf(res) };
  } catch {
    return { ok: false, status: 0, retryAfter: null };
  }
}

/** Любой метод Bot API. Не бросает исключений: false — сеть, неверный токен или ошибка Telegram. */
export async function callBot(
  token: string,
  method: string,
  body: Record<string, unknown>,
  fetchImpl: Fetch = fetch,
): Promise<boolean> {
  return (await callBotResult(token, method, body, fetchImpl)).ok;
}

/**
 * Сообщение в чат (parse_mode HTML). Не бросает исключений: false — не доставлено
 * (сеть, неверный токен или покупатель не запускал бота / заблокировал его).
 */
export const sendMessage = (token: string, chatId: string | number, text: string, fetchImpl: Fetch = fetch) =>
  callBot(token, 'sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }, fetchImpl);

/** Тело sendPhoto: новый файл — multipart, уже загруженное фото — JSON с file_id. */
function photoRequest(chatId: string | number, photo: PhotoUpload | string, caption: string): RequestInit {
  if (typeof photo === 'string') {
    return {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, photo, caption, parse_mode: 'HTML' }),
    };
  }
  const form = new FormData();
  form.append('chat_id', String(chatId));
  form.append('caption', caption);
  form.append('parse_mode', 'HTML');
  form.append('photo', new Blob([photo.bytes], { type: photo.mime }), `photo.${photo.mime.slice('image/'.length)}`);
  return { method: 'POST', body: form };
}

/**
 * Фото с подписью (parse_mode HTML). photo — файл с телефона или file_id уже загруженного фото.
 * Возвращает file_id самой большой копии у Telegram; null — не доставлено. Не бросает исключений.
 */
export async function sendPhoto(
  token: string,
  chatId: string | number,
  photo: PhotoUpload | string,
  caption: string,
  fetchImpl: Fetch = fetch,
): Promise<string | null> {
  try {
    const res = await fetchImpl(`${API}/bot${token}/sendPhoto`, photoRequest(chatId, photo, caption));
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const result = isObj(data) ? data.result : undefined;
    return isObj(result) ? largestPhotoId(result.photo) : null;
  } catch {
    return null;
  }
}

/** Файл для sendDocument: текст кодируется в UTF-8 как есть (BOM в начале строки сохраняется). */
export type DocumentUpload = { name: string; mime: string; content: string | Uint8Array };

/**
 * Файл в чат с подписью (parse_mode HTML), multipart. Бот может отправить до 50 МБ.
 * Не бросает исключений: false — не доставлено (сеть, токен, менеджер не запускал бота).
 */
export async function sendDocument(
  token: string,
  chatId: string | number,
  doc: DocumentUpload,
  caption: string,
  fetchImpl: Fetch = fetch,
): Promise<boolean> {
  try {
    const form = new FormData();
    form.append('chat_id', String(chatId));
    form.append('caption', caption);
    form.append('parse_mode', 'HTML');
    form.append('document', new Blob([doc.content], { type: doc.mime }), doc.name);
    const res = await fetchImpl(`${API}/bot${token}/sendDocument`, { method: 'POST', body: form });
    return res.ok;
  } catch {
    return false;
  }
}

// Путь из getFile вида photos/file_12.jpg; без «..» и лишних символов — подставляется в адрес
const FILE_PATH = /^[\w\-/.]{1,256}$/;

/** Скачивает фото по file_id (getFile → файловый сервер). null — нет файла или сбой. Не бросает исключений. */
export async function downloadPhoto(
  token: string,
  fileId: string,
  fetchImpl: Fetch = fetch,
): Promise<{ mime: PhotoMime; bytes: ArrayBuffer } | null> {
  try {
    const meta = await fetchImpl(`${API}/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`);
    if (!meta.ok) return null;
    const data: unknown = await meta.json();
    const result = isObj(data) ? data.result : undefined;
    const path = isObj(result) && typeof result.file_path === 'string' ? result.file_path : '';
    if (!FILE_PATH.test(path) || path.includes('..')) return null;
    const file = await fetchImpl(`${API}/file/bot${token}/${path}`);
    if (!file.ok) return null;
    return { mime: photoMimeFromPath(path), bytes: await file.arrayBuffer() };
  } catch {
    return null;
  }
}
