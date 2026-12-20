/** LocationManager (Bot API 8.0+): геолокация через Telegram, со своим запросом доступа. */
export type TgLocationManager = {
  isInited: boolean;
  isLocationAvailable: boolean;
  isAccessRequested: boolean;
  isAccessGranted: boolean;
  init: (cb?: () => void) => void;
  /** null — покупатель отказал или геолокация недоступна */
  getLocation: (cb: (data: { latitude: number; longitude: number } | null) => void) => void;
  openSettings: () => void;
};

/** Минимальный тип Telegram WebApp — только то, что использует приложение. */
export type TgWebApp = {
  initData: string;
  initDataUnsafe: {
    user?: {
      id: number;
      language_code?: string;
      first_name?: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
    };
  };
  ready: () => void;
  expand: () => void;
  openTelegramLink: (url: string) => void;
  /** Внешняя ссылка во встроенном браузере Telegram (страница оплаты Payme/Click) */
  openLink?: (url: string) => void;
  /** Нативный диалог «ОК / Отмена» (Bot API 6.2+), вместо window.confirm */
  showConfirm?: (message: string, callback?: (ok: boolean) => void) => void;
  HapticFeedback?: { impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void };
  /** Есть только в Telegram с Bot API 8.0+ (задача #38) */
  LocationManager?: TgLocationManager;
  BackButton: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
};

export const BOT_USERNAME = process.env.NEXT_PUBLIC_BOT_USERNAME || 'UNICOM_MARKET_bot';
export const BOT_URL = `https://t.me/${BOT_USERNAME}`;

export function getWebApp(): TgWebApp | null {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp ?? null;
}

export function haptic() {
  getWebApp()?.HapticFeedback?.impactOccurred('light');
}

/**
 * Нативное подтверждение Telegram. false — диалог недоступен (обычный браузер или старый клиент):
 * тогда страница показывает своё подтверждение.
 */
export function showTelegramConfirm(message: string, onResult: (ok: boolean) => void): boolean {
  const wa = getWebApp();
  if (!wa?.showConfirm) return false;
  try {
    wa.showConfirm(message, onResult);
    return true;
  } catch {
    // Клиент старше Bot API 6.2 бросает WebAppMethodUnsupported
    return false;
  }
}

/** Открывает ссылку t.me: внутри Telegram — нативно, в браузере — новой вкладкой. */
export function openTelegramUrl(url: string) {
  const wa = getWebApp();
  if (wa) wa.openTelegramLink(url);
  else window.open(url, '_blank', 'noopener');
}

/** Открывает внешнюю https-ссылку: внутри Telegram — через openLink, в браузере — новой вкладкой. */
export function openExternalUrl(url: string) {
  const wa = getWebApp();
  if (wa?.openLink) wa.openLink(url);
  else window.open(url, '_blank', 'noopener');
}

/** Открывает чат с ботом. */
export const openBot = () => openTelegramUrl(BOT_URL);
