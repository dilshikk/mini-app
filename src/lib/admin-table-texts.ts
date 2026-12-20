import type { L10n, Lang } from '@/lib/i18n';

/** Тексты таблиц админки на компьютере (задача #55). */
const TEXTS = {
  col_order: { ru: 'Заказ', uz: 'Buyurtma' },
  col_date: { ru: 'Дата', uz: 'Sana' },
  col_status: { ru: 'Статус', uz: 'Holat' },
  col_product: { ru: 'Товар', uz: 'Mahsulot' },
  col_min_total: { ru: 'Мин. сумма', uz: 'Minimal summa' },
  order_pick: { ru: 'Выберите заказ', uz: 'Buyurtmani tanlang' },
  order_pick_hint: {
    ru: 'Нажмите на строку таблицы — детали заказа откроются здесь.',
    uz: 'Jadval qatorini bosing — buyurtma tafsilotlari shu yerda ochiladi.',
  },
  open_page: { ru: 'Открыть отдельно', uz: 'Alohida ochish' },
  close: { ru: 'Закрыть', uz: 'Yopish' },
  no_expiry: { ru: 'Бессрочно', uz: 'Muddatsiz' },
  edit: { ru: 'Изменить', uz: 'Tahrirlash' },
} satisfies Record<string, L10n>;

export type AdminTableTextKey = keyof typeof TEXTS;

export const adminTableText = (key: AdminTableTextKey, lang: Lang): string => TEXTS[key][lang];
