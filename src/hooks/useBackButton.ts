import { useEffect } from 'react';

import { useGoBack } from '@/hooks/useGoBack';
import { getWebApp } from '@/lib/telegram';

/**
 * Показывает нативную кнопку «Назад» Telegram на внутренних страницах.
 * Без истории (страница открыта по ссылке из бота) ведёт к родительскому экрану, а не закрывает приложение.
 */
export function useBackButton(enabled: boolean) {
  const goBack = useGoBack();

  useEffect(() => {
    const button = getWebApp()?.BackButton;
    if (!button) return;
    if (!enabled) {
      button.hide();
      return;
    }
    const onBack = () => void goBack();
    button.show();
    button.onClick(onBack);
    return () => {
      button.offClick(onBack);
      button.hide();
    };
  }, [enabled, goBack]);
}
