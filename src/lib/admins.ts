/**
 * Telegram ID администраторов из ADMIN_IDS: через запятую или пробел.
 * Нечисловые и некорректные значения пропускаются.
 */
export function parseAdminIds(raw: string | undefined): Set<number> {
  const ids = new Set<number>();
  for (const part of (raw ?? '').split(/[\s,]+/)) {
    if (!/^\d{1,16}$/.test(part)) continue;
    const id = Number(part);
    if (Number.isSafeInteger(id) && id > 0) ids.add(id);
  }
  return ids;
}

export const isAdminId = (id: number, raw: string | undefined = process.env.ADMIN_IDS) => parseAdminIds(raw).has(id);
