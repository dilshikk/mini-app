import '../styles/globals.css';

import type { AppProps } from 'next/app';
import { Manrope } from 'next/font/google';
import { useEffect, useState } from 'react';

import OpenInTelegram from '@/components/OpenInTelegram';
import { LangProvider } from '@/context/lang';
import { ToastProvider } from '@/context/toast';
import { rememberEntry } from '@/hooks/useGoBack';
import { isAdminPath } from '@/lib/admin-nav';
import { applyOverrides, parseOverrides } from '@/lib/catalog-overrides';
import { applyCustomCatalog, parseCustomCatalog } from '@/lib/custom-catalog';
import { applyProductPhotos, parseProductPhotos } from '@/lib/product-photos';
import { applyProductTexts, parseProductTexts } from '@/lib/product-texts';
import { getWebApp } from '@/lib/telegram';

const manrope = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--font-sans', display: 'swap' });

type Gate = 'checking' | 'ok' | 'blocked';

// В режиме разработки магазин можно открыть в обычном браузере
const ALLOW_BROWSER = process.env.NODE_ENV !== 'production';
const CATALOG_TIMEOUT_MS = 4000;

/**
 * Свои блюда и категории, цены, тексты и список фото из админки применяются до показа страниц. При ошибке или таймауте магазин работает
 * со значениями из кода.
 */
async function loadCatalogOverrides(): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CATALOG_TIMEOUT_MS);
  try {
    const res = await fetch('/api/catalog', { signal: controller.signal });
    if (!res.ok) return;
    const data: unknown = await res.json();
    const body =
      data && typeof data === 'object'
        ? (data as { overrides?: unknown; photos?: unknown; custom?: unknown; texts?: unknown })
        : {};
    // Сначала свои товары: правки цен применяются и к ним
    applyCustomCatalog(parseCustomCatalog(body.custom));
    applyOverrides(parseOverrides(body.overrides));
    applyProductTexts(parseProductTexts(body.texts));
    applyProductPhotos(parseProductPhotos(body.photos));
  } catch {
    // каталог из кода
  } finally {
    clearTimeout(timer);
  }
}

function MyApp({ Component, pageProps }: AppProps) {
  const [gate, setGate] = useState<Gate>('checking');

  useEffect(() => {
    // Первая страница сессии: с неё «Назад» ведёт к родительскому экрану
    rememberEntry();
    const webApp = getWebApp();
    if (!webApp || !webApp.initData) {
      // Админка открывается и в обычном браузере: вход по ссылке от бота (/admin, задача #55)
      if (!ALLOW_BROWSER && !isAdminPath(window.location.pathname)) {
        setGate('blocked');
        return;
      }
      void loadCatalogOverrides().then(() => setGate('ok'));
      return;
    }
    webApp.ready();
    webApp.expand();
    const valid = fetch('/api/validate-hash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hash: webApp.initData }),
    })
      .then((res) => res.ok)
      .catch(() => false);
    void Promise.all([valid, loadCatalogOverrides()]).then(([ok]) => setGate(ok ? 'ok' : 'blocked'));
  }, []);

  return (
    <div className={`${manrope.variable} font-sans`}>
      <LangProvider>
        <ToastProvider>
          {gate === 'checking' && <Splash />}
          {gate === 'blocked' && <OpenInTelegram />}
          {gate === 'ok' && <Component {...pageProps} />}
        </ToastProvider>
      </LangProvider>
    </div>
  );
}

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <span className="text-2xl font-black tracking-tight">
        UNICOM <span className="text-rust">MARKET</span>
      </span>
    </div>
  );
}

export default MyApp;
