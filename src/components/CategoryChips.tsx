import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

import type { Chip } from '@/lib/menu-nav';

// Больше чипсов в несколько строк занимают пол-экрана — тогда одна строка с прокруткой
const WRAP_LIMIT = 8;

type Props = { items: Chip[]; active: string };

/** Чипсы «Все» и категории раздела. active — key активного чипса. */
export default function CategoryChips({ items, active }: Props) {
  const wrap = items.length <= WRAP_LIMIT;
  const scroller = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  // Прокручиваем ленту к выбранной категории, чтобы гостю не листать её заново.
  // При открытии страницы — сразу, при смене категории на той же странице — плавно.
  useEffect(() => {
    const box = scroller.current;
    if (!box || wrap) return;
    const el = box.querySelector<HTMLElement>('[aria-current="page"]');
    if (el) {
      const left = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
      box.scrollTo({ left: Math.max(0, left), behavior: mounted.current ? 'smooth' : 'auto' });
    }
    mounted.current = true;
  }, [active, wrap]);

  return (
    <div
      ref={scroller}
      className={wrap ? 'flex flex-wrap gap-2' : 'no-scrollbar relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-1'}
    >
      {items.map((chip) => {
        const isActive = chip.key === active;
        return (
          <Link
            key={chip.key}
            href={chip.href}
            scroll={false}
            aria-current={isActive ? 'page' : undefined}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition ${
              isActive ? 'border-navy bg-navy text-white' : 'border-navy-200 bg-white text-navy-700 hover:border-navy-300'
            }`}
          >
            {chip.icon === 'heart' && (
              <Heart className={`h-3.5 w-3.5 ${isActive ? 'fill-white' : 'fill-honey text-honey'}`} />
            )}
            {chip.label}
          </Link>
        );
      })}
    </div>
  );
}
