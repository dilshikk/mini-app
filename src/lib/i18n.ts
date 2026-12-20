/** Языки мини-приложения — те же, что на сайте mado.uz. */
export const LANGS = ['ru', 'uz', 'en', 'tr'] as const;
export type Lang = (typeof LANGS)[number];
export type L10n = Record<Lang, string>;

type Row = readonly [ru: string, uz: string, en: string, tr: string];

const d = {
  home: ['Главная', 'Bosh sahifa', 'Home', 'Ana sayfa'],
  search: ['Поиск', 'Qidiruv', 'Search', 'Ara'],
  back: ['Назад', 'Orqaga', 'Back', 'Geri'],
  close: ['Закрыть', 'Yopish', 'Close', 'Kapat'],
  search_placeholder: ['Поиск блюд...', 'Taomlarni qidirish...', 'Search dishes...', 'Yemek ara...'],
  all: ['Все', 'Hammasi', 'All', 'Tümü'],
  menu: ['Меню', 'Menyu', 'Menu', 'Menü'],
  other: ['Другое', 'Boshqa', 'Other', 'Diğer'],
  popular: ['Популярное', 'Ommabop', 'Popular', 'Popüler'],
  favorites: ['Избранное', 'Sevimlilar', 'Favorites', 'Favoriler'],
  add_favorite: ['В избранное', 'Sevimlilarga qo‘shish', 'Add to favorites', 'Favorilere ekle'],
  remove_favorite: ['Убрать из избранного', 'Sevimlilardan olib tashlash', 'Remove from favorites', 'Favorilerden çıkar'],
  favorites_empty: ['В избранном пока пусто', 'Sevimlilar hozircha bo‘sh', 'No favorites yet', 'Henüz favori yok'],
  favorites_empty_hint: [
    'Нажмите на сердечко у блюда, чтобы сохранить его здесь.',
    'Taomni shu yerda saqlash uchun yurakchani bosing.',
    'Tap the heart on a dish to save it here.',
    'Buraya kaydetmek için yemekteki kalbe dokunun.',
  ],
  signature: ['Фирменное', 'Firmaviy', 'Signature', 'Özel'],
  new: ['Новинка', 'Yangi', 'New', 'Yeni'],
  vegetarian: ['Вегетарианское', 'Vegetarian', 'Vegetarian', 'Vejetaryen'],
  spicy: ['Острое', 'Achchiq', 'Spicy', 'Acı'],
  sum: ['сум', 'so‘m', 'UZS', 'UZS'],
  description: ['Описание', 'Tavsif', 'Description', 'Açıklama'],
  related: ['Вам может понравиться', 'Sizga yoqishi mumkin', 'You may also like', 'Bunları da beğenebilirsiniz'],
  empty_list: ['Здесь пока нет блюд', 'Bu yerda hozircha taom yo‘q', 'No dishes here yet', 'Burada henüz yemek yok'],
  empty_list_hint: [
    'Загляните в другие категории.',
    'Boshqa kategoriyalarni ko‘ring.',
    'Take a look at other categories.',
    'Diğer kategorilere göz atın.',
  ],
  go_menu: ['Открыть меню', 'Menyuni ochish', 'Open the menu', 'Menüyü aç'],
  search_results: ['Результаты поиска', 'Qidiruv natijalari', 'Search results', 'Arama sonuçları'],
  search_hint: [
    'Введите название блюда, например «плов» или «чизкейк».',
    'Taom nomini kiriting, masalan «palov» yoki «chizkeyk».',
    'Type a dish name, for example “plov” or “cheesecake”.',
    'Bir yemek adı yazın, örneğin “pilav” veya “cheesecake”.',
  ],
  nothing_found: ['Ничего не найдено', 'Hech narsa topilmadi', 'Nothing found', 'Sonuç bulunamadı'],
  nothing_found_hint: [
    'Проверьте написание или посмотрите меню целиком.',
    'Yozilishini tekshiring yoki butun menyuni ko‘ring.',
    'Check the spelling or browse the full menu.',
    'Yazımı kontrol edin veya tüm menüye göz atın.',
  ],
  load_error: ['Не удалось загрузить меню', 'Menyuni yuklab bo‘lmadi', 'Could not load the menu', 'Menü yüklenemedi'],
  retry: ['Повторить', 'Qayta urinish', 'Try again', 'Tekrar dene'],
  page_not_found: ['Страница не найдена', 'Sahifa topilmadi', 'Page not found', 'Sayfa bulunamadı'],
  dish_not_found: ['Блюдо не найдено', 'Taom topilmadi', 'Dish not found', 'Yemek bulunamadı'],
  dish_not_found_hint: [
    'Возможно, его убрали из меню.',
    'Ehtimol, u menyudan olib tashlangan.',
    'It may have been removed from the menu.',
    'Menüden kaldırılmış olabilir.',
  ],
} as const satisfies Record<string, Row>;

export type TKey = keyof typeof d;

export function translate(lang: Lang, key: TKey): string {
  return d[key][LANGS.indexOf(lang)];
}

/** «1 блюдо», «2 блюда», «5 блюд» / «5 ta taom» / «5 dishes» / «5 yemek» */
export function countLabel(n: number, lang: Lang): string {
  if (lang === 'uz') return `${n} ta taom`;
  if (lang === 'en') return n === 1 ? '1 dish' : `${n} dishes`;
  if (lang === 'tr') return `${n} yemek`;
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} блюдо`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} блюда`;
  return `${n} блюд`;
}

/** «en-US», «TR», «uz_UZ» → код языка, если он есть в приложении. */
export function parseLang(value: unknown): Lang | null {
  if (typeof value !== 'string') return null;
  const base = value.trim().toLowerCase().split(/[-_]/)[0];
  return LANGS.find((l) => l === base) ?? null;
}

// Гостям из этих стран понятнее русский, чем английский
const RU_SPEAKING = ['uk', 'be', 'kk', 'ky', 'tg', 'hy', 'ka'];

/** Язык по настройке Telegram гостя: свой — если есть, иначе русский или английский. */
export function langFromTelegram(code: string | null | undefined): Lang {
  const known = parseLang(code);
  if (known) return known;
  const base = typeof code === 'string' ? code.trim().toLowerCase().split(/[-_]/)[0] : '';
  if (!base) return 'ru';
  return RU_SPEAKING.includes(base) ? 'ru' : 'en';
}

/**
 * Язык при открытии: ?lang= из ссылки бота → выбор гостя в приложении → язык Telegram.
 * Бот передаёт ?lang= при каждом открытии, поэтому он важнее сохранённого выбора.
 */
export function pickLang(source: { query?: string | null; saved?: string | null; telegram?: string | null }): Lang {
  return parseLang(source.query) ?? parseLang(source.saved) ?? langFromTelegram(source.telegram);
}
