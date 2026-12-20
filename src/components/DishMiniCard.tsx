import Link from 'next/link';

import { useLang } from '@/context/lang';
import type { MenuDish } from '@/lib/menu';

import PriceTag from './PriceTag';
import ProductImage from './ProductImage';

/** Компактная карточка для «Вам может понравиться»: фото слева, название и цена справа. */
export default function DishMiniCard({ dish }: { dish: MenuDish }) {
  const { lang } = useLang();
  const name = dish.name[lang];
  return (
    <Link
      href={`/product/${dish.id}`}
      className="flex w-60 shrink-0 items-center gap-3 rounded-2xl border border-navy-200/70 bg-white p-2 transition active:opacity-80"
    >
      <ProductImage src={dish.image} alt={name} className="h-14 w-14 shrink-0 rounded-xl" iconClassName="h-6 w-6" />
      <span className="min-w-0">
        <span className="line-clamp-2 text-[13px] font-semibold leading-snug">{name}</span>
        <span className="block pt-1">
          <PriceTag price={dish.price} />
        </span>
      </span>
    </Link>
  );
}
