import type { L10n, Lang } from '@/lib/i18n';

/** Тексты входа в админку из браузера (задача #55). */
const TEXTS = {
  login_title: { ru: 'Вход в админку', uz: 'Admin panelga kirish' },
  login_working: { ru: 'Входим…', uz: 'Kirilmoqda…' },
  login_expired: { ru: 'Ссылка устарела или уже использована', uz: 'Havola eskirgan yoki allaqachon ishlatilgan' },
  login_expired_hint: {
    ru: 'Отправьте боту /admin — он пришлёт новую ссылку. Ссылка действует 10 минут и срабатывает один раз.',
    uz: 'Botga /admin yuboring — u yangi havola yuboradi. Havola 10 daqiqa amal qiladi va bir marta ishlaydi.',
  },
  login_forbidden: { ru: 'Нет доступа', uz: 'Ruxsat yo‘q' },
  login_forbidden_hint: {
    ru: 'Ваш Telegram ID нет в списке администраторов (ADMIN_IDS).',
    uz: 'Telegram ID raqamingiz administratorlar ro‘yxatida (ADMIN_IDS) yo‘q.',
  },
  login_error: { ru: 'Не удалось войти', uz: 'Kirib bo‘lmadi' },
  login_required: { ru: 'Войдите через бота', uz: 'Bot orqali kiring' },
  login_required_hint: {
    ru: 'Отправьте боту команду /admin — он пришлёт ссылку для входа в админку с этого устройства.',
    uz: 'Botga /admin buyrug‘ini yuboring — u ushbu qurilmadan admin panelga kirish havolasini yuboradi.',
  },
  logout: { ru: 'Выйти', uz: 'Chiqish' },
} satisfies Record<string, L10n>;

export type AdminLoginTextKey = keyof typeof TEXTS;

export const adminLoginText = (key: AdminLoginTextKey, lang: Lang): string => TEXTS[key][lang];
