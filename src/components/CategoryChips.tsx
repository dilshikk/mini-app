import Link from 'next/link';

import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { orderedCategories } from '@/lib/menu';

type Props = { active: string };

/** Горизонтальные чипсы: «Все» и категории меню. active — 'all' или id категории. */
export default function CategoryChips({ active }: Props) {
  const { lang, t } = useLang();
  const menu = useMenu();
  const chips = [
    { key: 'all', href: '/catalog', label: t('all') },
    ...orderedCategories(menu).map((c) => ({ key: String(c.id), href: `/catalog/${c.id}`, label: c.title[lang] })),
  ];

  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={chip.href}
          className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
            active === chip.key ? 'bg-cocoa text-white shadow-pop' : 'bg-white/80 text-cocoa-700 shadow-card'
          }`}
        >
          {chip.label}
        </Link>
      ))}
    </div>
  );
}
