import Link from 'next/link';

import type { Chip } from '@/lib/menu-nav';

// Больше чипсов в несколько строк занимают пол-экрана — тогда одна строка с прокруткой
const WRAP_LIMIT = 8;

type Props = { items: Chip[]; active: string };

/** Чипсы «Все» и категории раздела. active — key активного чипса. */
export default function CategoryChips({ items, active }: Props) {
  const wrap = items.length <= WRAP_LIMIT;
  return (
    <div className={wrap ? 'flex flex-wrap gap-2' : 'no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1'}>
      {items.map((chip) => {
        const isActive = chip.key === active;
        return (
          <Link
            key={chip.key}
            href={chip.href}
            aria-current={isActive ? 'page' : undefined}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition ${
              isActive ? 'border-navy bg-navy text-white' : 'border-navy-200 bg-white text-navy-700 hover:border-navy-300'
            }`}
          >
            {chip.label}
          </Link>
        );
      })}
    </div>
  );
}
