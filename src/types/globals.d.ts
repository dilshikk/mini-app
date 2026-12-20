import type { TgWebApp } from '@/lib/telegram';

declare global {
  interface Window {
    Telegram?: { WebApp: TgWebApp };
  }

  namespace NodeJS {
    interface ProcessEnv {
      BOT_TOKEN?: string;
      /** Чат (или группа) менеджеров, куда бот отправляет новые заказы */
      ADMIN_CHAT_ID?: string;
      NEXT_PUBLIC_BOT_USERNAME?: string;
    }
  }
}

export {};
