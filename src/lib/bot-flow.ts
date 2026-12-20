import { createLoginToken, deleteAllSessions, LOGIN_TOKEN_TTL_MIN } from '@/lib/admin-session';
import type { TgUser } from '@/lib/auth';
import type { Db } from '@/lib/db';

/**
 * Бот делает две вещи: открывает меню (мини-приложение) и выдаёт админам ссылку для входа в админку.
 * /start, /menu, /help — кнопка «Меню»; /admin — одноразовая ссылка для входа из браузера;
 * /admin_logout — выйти на всех устройствах.
 */

type Obj = Record<string, unknown>;
export type Lang = 'ru' | 'uz';

export type BotCommand = 'menu' | 'admin-link' | 'admin-logout';
export type BotEvent = { kind: BotCommand; user: TgUser; chatId: number };

export type BotApi = (method: string, body: Record<string, unknown>) => Promise<boolean>;

export type BotDeps = {
  /** null — база не настроена: меню работает, вход в админку нет */
  db: Db | null;
  api: BotApi;
  webAppUrl: string;
  isAdmin: (telegramId: number) => boolean;
  /** Подмена для тестов */
  newLoginToken?: (db: Db, telegramId: number) => Promise<string | null>;
};

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isId = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v);

const COMMAND = /^\/([a-z_]+)(?:@\w+)?(?:\s|$)/i;

/** Команды со своим действием; /start и всё остальное показывают меню. */
const COMMANDS: Record<string, BotCommand> = {
  admin: 'admin-link',
  admin_logout: 'admin-logout',
};

const langOf = (user: TgUser): Lang => (user.language_code?.toLowerCase().startsWith('uz') ? 'uz' : 'ru');

/** Сообщение из личного чата с ботом → событие. Всё остальное (группы, каналы, кнопки) пропускается. */
export function parseUpdate(raw: unknown): BotEvent | null {
  if (!isObj(raw) || !isObj(raw.message)) return null;
  const msg = raw.message;
  const chat = msg.chat;
  if (!isObj(chat) || chat.type !== 'private' || !isId(chat.id)) return null;
  const from = msg.from;
  if (!isObj(from) || !isId(from.id) || from.is_bot === true) return null;
  const user: TgUser = {
    id: from.id,
    username: typeof from.username === 'string' ? from.username : undefined,
    first_name: typeof from.first_name === 'string' ? from.first_name : undefined,
    last_name: typeof from.last_name === 'string' ? from.last_name : undefined,
    language_code: typeof from.language_code === 'string' ? from.language_code : undefined,
  };
  const text = typeof msg.text === 'string' ? msg.text : '';
  const match = COMMAND.exec(text.trim());
  const kind = (match && COMMANDS[match[1].toLowerCase()]) || 'menu';
  return { kind, user, chatId: chat.id };
}

const TEXTS = {
  welcome: {
    ru: (name: string) => `Здравствуйте${name ? `, ${name}` : ''}! 👋\n\nОткройте меню — нажмите кнопку ниже.`,
    uz: (name: string) => `Assalomu alaykum${name ? `, ${name}` : ''}! 👋\n\nMenyuni ochish uchun pastdagi tugmani bosing.`,
  },
  menuButton: { ru: '🍽 Открыть меню', uz: '🍽 Menyuni ochish' },
  unavailable: { ru: 'Команда недоступна.', uz: 'Buyruq mavjud emas.' },
  adminLink: {
    ru: (min: number) => `Ссылка для входа в админку. Действует ${min} минут и срабатывает один раз.`,
    uz: (min: number) => `Admin panelga kirish havolasi. ${min} daqiqa amal qiladi va bir marta ishlaydi.`,
  },
  adminLinkButton: { ru: 'Войти в админку', uz: 'Admin panelga kirish' },
  adminCooldown: {
    ru: 'Ссылка уже была выдана меньше минуты назад. Подождите немного и повторите.',
    uz: 'Havola bir daqiqadan kam oldin berilgan. Biroz kuting va qayta urinib ko‘ring.',
  },
  loggedOut: {
    ru: (n: number) => `Вы вышли из админки на всех устройствах (закрыто сессий: ${n}).`,
    uz: (n: number) => `Barcha qurilmalarda admin paneldan chiqildi (yopilgan seanslar: ${n}).`,
  },
};

const send = (api: BotApi, chatId: number, text: string, extra: Record<string, unknown> = {}) =>
  api('sendMessage', { chat_id: chatId, text, ...extra });

/** Адрес страницы входа с одноразовым токеном. */
export const adminLoginUrl = (webAppUrl: string, token: string) =>
  `${webAppUrl}/admin/login?token=${encodeURIComponent(token)}`;

export async function handleEvent(event: BotEvent, deps: BotDeps): Promise<void> {
  const { api, webAppUrl } = deps;
  const lang = langOf(event.user);

  switch (event.kind) {
    case 'menu':
      await send(api, event.chatId, TEXTS.welcome[lang](event.user.first_name ?? ''), {
        reply_markup: { inline_keyboard: [[{ text: TEXTS.menuButton[lang], web_app: { url: webAppUrl } }]] },
      });
      return;

    case 'admin-link': {
      // Не-админам — «Команда недоступна», без подсказок о том, что такая команда существует
      if (!deps.isAdmin(event.user.id)) {
        await send(api, event.chatId, TEXTS.unavailable[lang]);
        return;
      }
      if (!deps.db) {
        await send(api, event.chatId, TEXTS.unavailable[lang]);
        return;
      }
      const token = await (deps.newLoginToken ?? createLoginToken)(deps.db, event.user.id);
      if (!token) {
        await send(api, event.chatId, TEXTS.adminCooldown[lang]);
        return;
      }
      // Кнопка — обычная url-ссылка (не web_app), чтобы её можно было открыть в браузере на компьютере
      await send(api, event.chatId, TEXTS.adminLink[lang](LOGIN_TOKEN_TTL_MIN), {
        reply_markup: { inline_keyboard: [[{ text: TEXTS.adminLinkButton[lang], url: adminLoginUrl(webAppUrl, token) }]] },
      });
      return;
    }

    case 'admin-logout': {
      if (!deps.db) {
        await send(api, event.chatId, TEXTS.unavailable[lang]);
        return;
      }
      const closed = await deleteAllSessions(deps.db, event.user.id);
      // Выйти можно и после удаления из ADMIN_IDS: сессии всё равно уже не дают доступа
      if (closed === 0 && !deps.isAdmin(event.user.id)) {
        await send(api, event.chatId, TEXTS.unavailable[lang]);
        return;
      }
      await send(api, event.chatId, TEXTS.loggedOut[lang](closed));
      return;
    }
  }
}
