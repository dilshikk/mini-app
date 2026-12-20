// Neon по HTTP отдаёт значения текстом: bigint и integer приходят строками

export function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (v === null || v === undefined || v === '' || !Number.isFinite(n)) throw new Error(`Expected a number, got ${String(v)}`);
  return n;
}

export const optNum = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : num(v));

export const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

export const optStr = (v: unknown): string | null => (v === null || v === undefined || v === '' ? null : String(v));
