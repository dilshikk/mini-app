import type { Lang } from './i18n';

export const formatNumber = (n: number) =>
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');

export const formatSum = (n: number, lang: Lang) => `${formatNumber(n)} ${lang === 'uz' ? 'so‘m' : 'сум'}`;

/** +998901234567 → +998 90 123 45 67 */
export function formatPhone(phone: string): string {
  const m = /^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  return m ? `+998 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : phone;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** «26.11.2026, 19:28» в часовом поясе устройства. Пустая строка для неверной даты. */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
