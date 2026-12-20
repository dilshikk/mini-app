import type { TgWebApp } from '@/lib/telegram';

declare global {
  interface Window {
    Telegram?: { WebApp: TgWebApp };
  }

  namespace NodeJS {
    interface ProcessEnv {
      /** Сайт, откуда берутся меню и фото. По умолчанию https://mado.uz */
      MADO_SITE_URL?: string;
      /** API сайта. По умолчанию MADO_SITE_URL + /api */
      MADO_API_URL?: string;
    }
  }
}

export {};
