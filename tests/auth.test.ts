import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';

import { verifyInitData } from '@/lib/auth';

const BOT_TOKEN = '123456:TEST-token';
const USER = { id: 42, first_name: 'Alisher', username: 'alisher' };
const now = () => Math.floor(Date.now() / 1000);

/** Собирает initData так же, как Telegram: data-check-string + HMAC-SHA256. */
function signInitData(fields: Record<string, string>, token = BOT_TOKEN): string {
  const checkString = Object.entries(fields)
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');
  // Uint8Array, а не Buffer: в TS 5.6 + @types/node 20.14 Buffer не считается BinaryLike.
  const secret = new Uint8Array(crypto.createHmac('sha256', 'WebAppData').update(token).digest());
  const hash = crypto.createHmac('sha256', secret).update(checkString).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}

const baseFields = (authDate = now()) => ({
  auth_date: String(authDate),
  query_id: 'AAE_test',
  user: JSON.stringify(USER),
});

describe('verifyInitData', () => {
  it('возвращает пользователя при верной подписи', () => {
    const user = verifyInitData(signInitData(baseFields()), BOT_TOKEN);
    assert.deepEqual(user, USER);
  });

  it('отклоняет подменённые данные пользователя', () => {
    const params = new URLSearchParams(signInitData(baseFields()));
    params.set('user', JSON.stringify({ ...USER, id: 1 }));
    assert.equal(verifyInitData(params.toString(), BOT_TOKEN), null);
  });

  it('отклоняет подпись другим токеном бота', () => {
    const raw = signInitData(baseFields(), '999:other-bot');
    assert.equal(verifyInitData(raw, BOT_TOKEN), null);
  });

  it('отклоняет initData без hash и с испорченным hash', () => {
    const params = new URLSearchParams(signInitData(baseFields()));
    const hash = params.get('hash') ?? '';

    params.delete('hash');
    assert.equal(verifyInitData(params.toString(), BOT_TOKEN), null);

    params.set('hash', hash.slice(0, -1) + (hash.endsWith('0') ? '1' : '0'));
    assert.equal(verifyInitData(params.toString(), BOT_TOKEN), null);

    params.set('hash', 'short');
    assert.equal(verifyInitData(params.toString(), BOT_TOKEN), null);
  });

  it('отклоняет истёкший auth_date (старше 24 часов)', () => {
    const raw = signInitData(baseFields(now() - 60 * 60 * 24 - 60));
    assert.equal(verifyInitData(raw, BOT_TOKEN), null);
  });

  it('учитывает свой срок действия maxAgeSec', () => {
    const raw = signInitData(baseFields(now() - 120));
    assert.equal(verifyInitData(raw, BOT_TOKEN, 60), null);
    assert.deepEqual(verifyInitData(raw, BOT_TOKEN, 600), USER);
  });

  it('отклоняет подписанные данные без auth_date или без пользователя', () => {
    const { auth_date: _skip, ...noDate } = baseFields();
    assert.equal(verifyInitData(signInitData(noDate), BOT_TOKEN), null);

    const { user: _user, ...noUser } = baseFields();
    assert.equal(verifyInitData(signInitData(noUser), BOT_TOKEN), null);

    const badUser = { ...baseFields(), user: '{not json' };
    assert.equal(verifyInitData(signInitData(badUser), BOT_TOKEN), null);
  });
});
