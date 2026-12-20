import '../styles/globals.css';

import type { AppProps } from 'next/app';
import { Manrope } from 'next/font/google';
import { useEffect } from 'react';

import { FavoritesProvider } from '@/context/favorites';
import { LangProvider } from '@/context/lang';
import { MenuProvider } from '@/context/menu';
import { rememberEntry } from '@/hooks/useGoBack';
import { getWebApp } from '@/lib/telegram';

// latin-ext: буквы узбекского и турецкого (ğ, ş, ı, ʻ)
const manrope = Manrope({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-sans', display: 'swap' });

function MyApp({ Component, pageProps }: AppProps) {
  useEffect(() => {
    // Первая страница сессии: с неё «Назад» ведёт к родительскому экрану
    rememberEntry();
    const webApp = getWebApp();
    webApp?.ready();
    webApp?.expand();
  }, []);

  return (
    <div className={`${manrope.variable} font-sans`}>
      <LangProvider>
        <MenuProvider>
          <FavoritesProvider>
            <Component {...pageProps} />
          </FavoritesProvider>
        </MenuProvider>
      </LangProvider>
    </div>
  );
}

export default MyApp;
