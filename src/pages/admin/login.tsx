import { KeyRound, Loader2, ShieldX } from 'lucide-react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

import { useLang } from '@/context/lang';
import { adminLoginText, type AdminLoginTextKey } from '@/lib/admin-login-texts';
import { BOT_URL } from '@/lib/telegram';

type State = 'working' | 'expired' | 'forbidden' | 'error';

const FAILURE: Record<Exclude<State, 'working'>, { title: AdminLoginTextKey; hint: AdminLoginTextKey }> = {
  expired: { title: 'login_expired', hint: 'login_expired_hint' },
  forbidden: { title: 'login_forbidden', hint: 'login_forbidden_hint' },
  error: { title: 'login_error', hint: 'login_expired_hint' },
};

const stateFor = (status: number): State =>
  status === 400 || status === 410 ? 'expired' : status === 403 ? 'forbidden' : 'error';

/**
 * /admin/login?token=… — ссылка от бота по команде /admin (задача #55).
 * Токен сразу убирается из адресной строки и обменивается POST-запросом на cookie-сессию:
 * превью ссылок и сканеры, которые не выполняют JS, его не тратят.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const [state, setState] = useState<State>('working');
  const started = useRef(false);

  useEffect(() => {
    if (!router.isReady || started.current) return;
    started.current = true;
    const token = typeof router.query.token === 'string' ? router.query.token : '';
    void router.replace('/admin/login', undefined, { shallow: true });
    if (!token) {
      setState('expired');
      return;
    }
    fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        if (res.ok) void router.replace('/admin');
        else setState(stateFor(res.status));
      })
      .catch(() => setState('error'));
  }, [router]);

  const failure = state === 'working' ? null : FAILURE[state];

  return (
    <>
      <Head>
        <title>{`${adminLoginText('login_title', lang)} — UNICOM MARKET`}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="text-3xl font-black tracking-tight">
          UNICOM <span className="text-rust">MARKET</span>
        </span>
        {failure ? (
          <>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-cocoa-100 text-cocoa-700">
              {state === 'forbidden' ? <ShieldX className="h-7 w-7" /> : <KeyRound className="h-7 w-7" />}
            </span>
            <h1 className="text-xl font-bold">{adminLoginText(failure.title, lang)}</h1>
            <p className="text-sm text-cocoa-500">{adminLoginText(failure.hint, lang)}</p>
            <a
              href={BOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl bg-cocoa px-6 py-3 font-semibold text-white shadow-pop"
            >
              {t('open_bot')}
            </a>
          </>
        ) : (
          <p className="flex items-center gap-2 text-cocoa-600">
            <Loader2 className="h-5 w-5 animate-spin" />
            {adminLoginText('login_working', lang)}
          </p>
        )}
      </main>
    </>
  );
}
