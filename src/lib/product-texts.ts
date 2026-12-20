import { products } from '@/data/catalog';
import { LIMITS, parseL10n, type Parsed } from '@/lib/custom-catalog';
import { isCustomProductId } from '@/lib/custom-ids';
import type { L10n } from '@/lib/i18n';

/**
 * Название и описание товаров из src/data/catalog.ts, изменённые в админке (без деплоя).
 * Модуль без серверных зависимостей: им пользуются и API, и браузер (как catalog-overrides).
 * Свои товары из админки (#6) сюда не входят: их тексты меняются в custom_products.
 */
export type TextInput = { name: L10n; desc: L10n };
export type ProductText = TextInput & { productId: string };

const asRecord = (raw: unknown): Record<string, unknown> | null =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;

const copy = (t: TextInput): TextInput => ({ name: { ...t.name }, desc: { ...t.desc } });

// Тексты из кода до любых правок. Снимок при загрузке модуля: свои товары (#6) сюда не попадают
const BASE = new Map<string, TextInput>(
  products.filter((p) => !isCustomProductId(p.id)).map((p) => [p.id, copy(p)]),
);

/** Товар из src/data/catalog.ts: только у таких текст меняется этой правкой. */
export const isCodeProduct = (id: unknown): id is string =>
  typeof id === 'string' && !isCustomProductId(id) && BASE.has(id);

/** Текст из кода («Как в каталоге»); undefined — не товар из кода. */
export function baseTextOf(productId: string): TextInput | undefined {
  const base = BASE.get(productId);
  return base ? copy(base) : undefined;
}

/**
 * Название (обязательно, до 120 символов) и описание (до 1000) на двух языках.
 * Заполнен один язык — второй берёт тот же текст, как у своих товаров.
 */
export function parseTextInput(raw: unknown): Parsed<TextInput> {
  const r = asRecord(raw);
  const name = r ? parseL10n(r.name, LIMITS.name, { required: true }) : null;
  if (!r || !name) return { ok: false, error: 'name' };
  const desc = parseL10n(r.desc, LIMITS.desc, { required: false, multiline: true });
  if (!desc) return { ok: false, error: 'desc' };
  return { ok: true, value: { name, desc } };
}

/** Одна правка из JSON (ответ /api/catalog или строка базы). null — не товар из кода или неверные поля. */
export function parseProductText(raw: unknown): ProductText | null {
  const r = asRecord(raw);
  if (!r || !isCodeProduct(r.productId)) return null;
  const parsed = parseTextInput(r);
  return parsed.ok ? { productId: r.productId, ...parsed.value } : null;
}

/** Список правок: неверные записи и повторы пропускаются. */
export function parseProductTexts(raw: unknown): ProductText[] {
  if (!Array.isArray(raw)) return [];
  const out: ProductText[] = [];
  for (const item of raw) {
    const t = parseProductText(item);
    if (t && !out.some((x) => x.productId === t.productId)) out.push(t);
  }
  return out;
}

const sameL10n = (a: L10n, b: L10n) => a.ru === b.ru && a.uz === b.uz;

/** Текст совпадает с кодом: правку хранить незачем. */
export function sameAsBase(productId: string, t: TextInput): boolean {
  const base = BASE.get(productId);
  return Boolean(base && sameL10n(base.name, t.name) && sameL10n(base.desc, t.desc));
}

/**
 * Применяет правки к товарам каталога на месте. Сначала каждый товар возвращается к тексту
 * из кода, поэтому удалённая правка не оставляет старый текст. Цену и остаток не трогает.
 */
export function applyProductTexts(list: readonly ProductText[]): void {
  const byId = new Map(list.map((t) => [t.productId, t]));
  for (const p of products) {
    const base = BASE.get(p.id);
    if (!base) continue;
    const t = byId.get(p.id) ?? base;
    p.name = { ...t.name };
    p.desc = { ...t.desc };
  }
}
