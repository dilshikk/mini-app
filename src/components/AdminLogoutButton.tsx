import { Loader2, LogOut } from 'lucide-react';
import { useState } from 'react';

import { useLang } from '@/context/lang';
import { adminLoginText } from '@/lib/admin-login-texts';
import { getWebApp } from '@/lib/telegram';

/** «Выйти» для входа из браузера. Внутри Telegram cookie-сессии нет — кнопка не показывается. */
export default function AdminLogoutButton({ className = '' }: { className?: string }) {
  const { lang } = useLang();
  const [busy, setBusy] = useState(false);
  if (getWebApp()?.initData) return null;

  const logout = async () => {
    setBusy(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // Нет сети: сессия истечёт сама, выйти везде можно командой /admin_logout
    }
    // Полная перезагрузка: данные админки не остаются в памяти страницы
    window.location.assign('/admin');
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void logout()}
      className={`items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-cocoa-600 transition hover:bg-cocoa-50 disabled:opacity-60 ${className}`}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
      {adminLoginText('logout', lang)}
    </button>
  );
}
