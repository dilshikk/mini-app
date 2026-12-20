import Link from 'next/link';

import { useLang } from '@/context/lang';
import { categories } from '@/data/catalog';

type Props = { active: string };

/** Горизонтальные чипсы: «Все», «Акции» и категории. */
export default function CategoryChips({ active }: Props) {
  const { lang, t } = useLang();
  const chips = [
    { slug: 'all', href: '/catalog', label: t('all') },
    { slug: 'sale', href: '/catalog/sale', label: t('sale') },
    ...categories.map((c) => ({ slug: c.slug, href: `/catalog/${c.slug}`, label: c.title[lang] })),
  ];

  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {chips.map((chip) => (
        <Link
          key={chip.slug}
          href={chip.href}
          className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
            active === chip.slug ? 'bg-cocoa text-white shadow-pop' : 'bg-white/80 text-cocoa-700 shadow-card'
          }`}
        >
          {chip.label}
        </Link>
      ))}
    </div>
  );
}
