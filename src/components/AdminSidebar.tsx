import Link from 'next/link';
import { useRouter } from 'next/router';

import { useLang } from '@/context/lang';
import { ADMIN_TABS, isAdminTabActive, tabLabel } from '@/lib/admin-nav';

import AdminLogoutButton from './AdminLogoutButton';

/** Боковое меню админки на широком экране (lg и шире). На телефоне и в Telegram — вкладки AdminTabs. */
export default function AdminSidebar() {
  const { lang, t } = useLang();
  const { pathname } = useRouter();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col gap-1 border-r border-cocoa-100 bg-white/80 p-4 backdrop-blur lg:flex">
      <Link href="/admin" className="px-3 pb-6 pt-2 text-xl font-black tracking-tight">
        UNICOM <span className="text-rust">MARKET</span>
      </Link>
      <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-widest text-cocoa-400">{t('admin')}</p>
      <nav className="flex flex-col gap-1">
        {ADMIN_TABS.map(({ href, label, icon: Icon }) => {
          const active = isAdminTabActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                active ? 'bg-cocoa text-white' : 'text-cocoa-700 hover:bg-cocoa-50'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {tabLabel(label, lang)}
            </Link>
          );
        })}
      </nav>
      <AdminLogoutButton className="mt-auto flex" />
    </aside>
  );
}
