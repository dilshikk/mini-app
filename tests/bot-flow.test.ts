import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { adminLoginUrl, handleEvent, parseUpdate, type BotApi, type BotDeps } from '@/lib/bot-flow';
import type { Db } from '@/lib/db';

const FAKE_DB = {} as Db;
const URL = 'https://menu.example.uz';

const message = (text: string, over: Record<string, unknown> = {}) => ({
  message: {
    chat: { id: 7, type: 'private' },
    from: { id: 7, first_name: 'Али', language_code: 'ru' },
    text,
    ...over,
  },
});

type Call = { method: string; body: Record<string, unknown> };

function setup(over: Partial<BotDeps> = {}) {
  const calls: Call[] = [];
  const api: BotApi = async (method, body) => {
    calls.push({ method, body });
    return true;
  };
  const deps: BotDeps = { db: FAKE_DB, api, webAppUrl: URL, isAdmin: () => false, ...over };
  return { calls, deps };
}

describe('parseUpdate', () => {
  it('/start и обычный текст открывают меню', () => {
    assert.equal(parseUpdate(message('/start'))?.kind, 'menu');
    assert.equal(parseUpdate(message('привет'))?.kind, 'menu');
  });

  it('узнаёт /admin и /admin_logout, в том числе с именем бота', () => {
    assert.equal(parseUpdate(message('/admin'))?.kind, 'admin-link');
    assert.equal(parseUpdate(message('/admin@my_bot'))?.kind, 'admin-link');
    assert.equal(parseUpdate(message('/admin_logout'))?.kind, 'admin-logout');
  });

  it('пропускает группы, ботов и не-сообщения', () => {
    assert.equal(parseUpdate(message('/start', { chat: { id: -100, type: 'group' } })), null);
    assert.equal(parseUpdate(message('/start', { from: { id: 8, is_bot: true } })), null);
    assert.equal(parseUpdate({ callback_query: {} }), null);
    assert.equal(parseUpdate(null), null);
  });
});

describe('handleEvent', () => {
  it('меню: кнопка открывает мини-приложение', async () => {
    const { calls, deps } = setup();
    await handleEvent(parseUpdate(message('/start'))!, deps);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, 'sendMessage');
    const keyboard = (calls[0].body.reply_markup as { inline_keyboard: Array<Array<{ web_app?: { url: string } }>> }).inline_keyboard;
    assert.equal(keyboard[0][0].web_app?.url, URL);
  });

  it('язык берётся из Telegram: uz → узбекский', async () => {
    const { calls, deps } = setup();
    const event = parseUpdate(message('/start', { from: { id: 7, first_name: 'Ali', language_code: 'uz' } }))!;
    await handleEvent(event, deps);
    assert.match(String(calls[0].body.text), /Assalomu alaykum/);
  });

  it('/admin не-админу: «Команда недоступна», токен не создаётся', async () => {
    let created = false;
    const { calls, deps } = setup({
      newLoginToken: async () => {
        created = true;
        return 'x';
      },
    });
    await handleEvent(parseUpdate(message('/admin'))!, deps);
    assert.equal(created, false);
    assert.match(String(calls[0].body.text), /недоступна/);
  });

  it('/admin админу: ссылка для входа обычной url-кнопкой', async () => {
    const { calls, deps } = setup({ isAdmin: () => true, newLoginToken: async () => 'tok' });
    await handleEvent(parseUpdate(message('/admin'))!, deps);
    const keyboard = (calls[0].body.reply_markup as { inline_keyboard: Array<Array<{ url?: string; web_app?: unknown }>> }).inline_keyboard;
    assert.equal(keyboard[0][0].url, adminLoginUrl(URL, 'tok'));
    assert.equal(keyboard[0][0].web_app, undefined);
  });

  it('/admin чаще раза в минуту: просит подождать', async () => {
    const { calls, deps } = setup({ isAdmin: () => true, newLoginToken: async () => null });
    await handleEvent(parseUpdate(message('/admin'))!, deps);
    assert.match(String(calls[0].body.text), /минуты назад/);
  });

  it('без базы меню работает, а вход в админку недоступен', async () => {
    const { calls, deps } = setup({ db: null, isAdmin: () => true });
    await handleEvent(parseUpdate(message('/start'))!, deps);
    await handleEvent(parseUpdate(message('/admin'))!, deps);
    assert.equal((calls[0].body.reply_markup as { inline_keyboard: unknown[] }).inline_keyboard.length, 1);
    assert.match(String(calls[1].body.text), /недоступна/);
  });
});
