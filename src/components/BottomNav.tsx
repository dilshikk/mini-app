import { Heart, Home, Search, UtensilsCrossed, type LucideIcon } from 'lucide-react';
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
  { href: '/favorites', label: 'favorites', icon: Heart, match: (p) => p.startsWith('/favorites') },
  { href: '/search', label: 'search', icon: Search, match: (p) => p.startsWith('/search') },
];

/** Плавающая тёмно-синяя панель внизу экрана. */
export default function BottomNav() {
  const { t } = useLang();
  const { pathname } = useRouter();

  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(12px+env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto flex h-[var(--nav-h)] items-center gap-1 rounded-full bg-navy px-2 shadow-pop">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-w-[68px] flex-col items-center gap-1 rounded-full px-2.5 py-2 text-[10px] font-medium transition ${
                active ? 'bg-white/15 text-white' : 'text-navy-300 hover:text-white'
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
