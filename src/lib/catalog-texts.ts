import type { CatalogError } from '@/lib/custom-catalog';
import type { L10n, Lang } from '@/lib/i18n';

/** Тексты добавления товаров и категорий в админке (задача #6). */
const TEXTS = {
  new_product: { ru: 'Новый товар', uz: 'Yangi mahsulot' },
  new_category: { ru: 'Новая категория', uz: 'Yangi kategoriya' },
  categories: { ru: 'Категории', uz: 'Kategoriyalar' },
  category: { ru: 'Категория', uz: 'Kategoriya' },
  name_ru: { ru: 'Название (рус.)', uz: 'Nomi (rus.)' },
  name_uz: { ru: 'Название (узб.)', uz: 'Nomi (o‘zb.)' },
  desc_ru: { ru: 'Описание (рус.)', uz: 'Tavsif (rus.)' },
  desc_uz: { ru: 'Описание (узб.)', uz: 'Tavsif (o‘zb.)' },
  title_ru: { ru: 'Название категории (рус.)', uz: 'Kategoriya nomi (rus.)' },
  title_uz: { ru: 'Название категории (узб.)', uz: 'Kategoriya nomi (o‘zb.)' },
  volume: { ru: 'Объём', uz: 'Hajmi' },
  volume_hint: { ru: 'Необязательно: «500» (мл) или «160 гр».', uz: 'Ixtiyoriy: «500» (ml) yoki «160 gr».' },
  pack_size: { ru: 'Штук в упаковке', uz: 'Qadoqdagi dona' },
  start_price: { ru: 'Цена за упаковку, сум', uz: 'Qadoq narxi, so‘m' },
  start_stock: { ru: 'Остаток, шт', uz: 'Qoldiq, dona' },
  price_hint: {
    ru: 'После добавления цена, старая цена и остаток меняются как у остальных товаров.',
    uz: 'Qo‘shilgandan keyin narx, eski narx va qoldiq boshqa mahsulotlardek o‘zgartiriladi.',
  },
  text_hint: {
    ru: 'Заполнен один язык — на втором покажется тот же текст.',
    uz: 'Bitta til to‘ldirilsa, ikkinchisida ham shu matn ko‘rinadi.',
  },
  hidden_product: { ru: 'Скрыть из магазина', uz: 'Do‘kondan yashirish' },
  hidden_category: { ru: 'Скрыть категорию вместе с её товарами', uz: 'Kategoriyani mahsulotlari bilan yashirish' },
  hidden: { ru: 'Скрыт', uz: 'Yashirin' },
  own: { ru: 'Свой', uz: 'Qo‘shilgan' },
  details: { ru: 'Название и описание', uz: 'Nomi va tavsifi' },
  text_edited: { ru: 'Текст изменён', uz: 'Matn o‘zgartirilgan' },
  create: { ru: 'Добавить', uz: 'Qo‘shish' },
  no_custom_categories: {
    ru: 'Своих категорий пока нет. Категории из каталога меняются в коде.',
    uz: 'Hozircha qo‘shilgan kategoriyalar yo‘q. Katalogdagi kategoriyalar kodda o‘zgartiriladi.',
  },
  no_categories: { ru: 'Сначала добавьте категорию.', uz: 'Avval kategoriya qo‘shing.' },
  err_title: { ru: 'Укажите название категории (до 60 символов)', uz: 'Kategoriya nomini kiriting (60 belgigacha)' },
  err_name: { ru: 'Укажите название товара (до 120 символов)', uz: 'Mahsulot nomini kiriting (120 belgigacha)' },
  err_desc: { ru: 'Описание — до 1000 символов', uz: 'Tavsif — 1000 belgigacha' },
  err_volume: { ru: 'Объём — до 20 символов', uz: 'Hajm — 20 belgigacha' },
  err_pack_size: { ru: 'Штук в упаковке — целое число от 1', uz: 'Qadoqdagi dona — 1 dan boshlab butun son' },
  err_category: { ru: 'Выберите категорию', uz: 'Kategoriyani tanlang' },
  err_price: { ru: 'Цена — целое число больше нуля', uz: 'Narx noldan katta butun son bo‘lishi kerak' },
  err_stock: { ru: 'Остаток — целое число от 0', uz: 'Qoldiq 0 dan boshlab butun son' },
} satisfies Record<string, L10n>;

export type CatalogTextKey = keyof typeof TEXTS;

export const catalogText = (key: CatalogTextKey, lang: Lang): string => TEXTS[key][lang];

export const CATALOG_ERRORS: Record<CatalogError, CatalogTextKey> = {
  title: 'err_title',
  name: 'err_name',
  desc: 'err_desc',
  volume: 'err_volume',
  pack_size: 'err_pack_size',
  category: 'err_category',
  price: 'err_price',
  stock: 'err_stock',
};
