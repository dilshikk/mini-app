import { Home, Search, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';

import { useLang } from '@/context/lang';
import type { TKey } from '@/lib/i18n';

type Item = { href: string; label: TKey; icon: LucideIcon; match: (path: string) => boolean };

const ITEMS: Item[] = [
  { href: '/', label: 'home', icon: Home, match: (p) => p === '/' },
  {
    href: '/catalog',
    label: 'menu',
    icon: UtensilsCrossed,
    match: (p) => p.startsWith('/catalog') || p.startsWith('/product'),
  },
  { href: '/search', label: 'search', icon: Search, match: (p) => p.startsWith('/search') },
];

export default function BottomNav() {
  const { t } = useLang();
  const { pathname } = useRouter();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[calc(12px+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex h-[var(--nav-h)] max-w-md items-center justify-around rounded-[28px] bg-cocoa px-1 shadow-pop">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-w-0 flex-col items-center gap-1 rounded-2xl px-4 py-2 text-[10px] font-semibold transition ${
                active ? 'bg-white/15 text-white' : 'text-cocoa-300'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="max-w-[64px] truncate">{t(label)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
