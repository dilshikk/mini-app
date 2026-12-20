import { DbError, type Db } from '@/lib/db';
import { parseProductTexts, type ProductText } from '@/lib/product-texts';
import { str } from '@/lib/sql-values';

/** Только для сервера: название и описание товаров из кода в product_texts (миграция 020). */

/** SQLSTATE: таблицы нет — миграция 020 ещё не применена */
const UNDEFINED_TABLE = '42P01';

export const isMissingTextsTable = (e: unknown) => e instanceof DbError && e.code === UNDEFINED_TABLE;

/**
 * Все правки текстов (неизвестные товары пропускаются). Таблицы нет (не выполнен pnpm db:migrate) —
 * пустой список: магазин показывает тексты из кода. Остальные ошибки пробрасываются.
 */
export async function loadProductTexts(db: Db): Promise<ProductText[]> {
  try {
    const rows = await db.query('SELECT product_id, name_ru, name_uz, desc_ru, desc_uz FROM product_texts');
    return parseProductTexts(
      rows.map((r) => ({
        productId: str(r.product_id),
        name: { ru: str(r.name_ru), uz: str(r.name_uz) },
        desc: { ru: str(r.desc_ru), uz: str(r.desc_uz) },
      })),
    );
  } catch (e) {
    if (isMissingTextsTable(e)) return [];
    throw e;
  }
}

export async function saveProductText(db: Db, t: ProductText, updatedBy: number): Promise<void> {
  await db.query(
    `INSERT INTO product_texts (product_id, name_ru, name_uz, desc_ru, desc_uz, updated_by)
VALUES ($1::text, $2::text, $3::text, $4::text, $5::text, $6::bigint)
ON CONFLICT (product_id) DO UPDATE SET
  name_ru = EXCLUDED.name_ru, name_uz = EXCLUDED.name_uz, desc_ru = EXCLUDED.desc_ru, desc_uz = EXCLUDED.desc_uz,
  updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [t.productId, t.name.ru, t.name.uz, t.desc.ru, t.desc.uz, updatedBy],
  );
}

/** «Как в каталоге»: удалить правку текста. */
export async function deleteProductText(db: Db, productId: string): Promise<void> {
  await db.query('DELETE FROM product_texts WHERE product_id = $1::text', [productId]);
}
