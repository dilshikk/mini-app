import Link from 'next/link';

import { useLang } from '@/context/lang';
import type { MenuDish } from '@/lib/menu';

import PriceTag from './PriceTag';
import ProductImage from './ProductImage';

type Props = { dish: MenuDish; className?: string };

/** Карточка блюда в меню: фото, название и цена. */
export default function ProductCard({ dish, className = '' }: Props) {
  const { lang, t } = useLang();
  const name = dish.name[lang];
  const badge = dish.isSignature ? t('signature') : dish.isNew ? t('new') : null;

  return (
    <Link
      href={`/product/${dish.id}`}
      className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-card transition active:opacity-80 ${className}`}
    >
      <div className="relative aspect-square overflow-hidden">
        <ProductImage
          src={dish.image}
          alt={name}
          className="h-full w-full"
          mediaClassName="transition duration-300 group-hover:scale-105"
        />
        {badge && (
          <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-rust">{badge}</span>
        )}
      </div>
      <h3 className="line-clamp-2 min-h-[2.5rem] px-3 pt-3 text-[13px] font-semibold leading-tight">{name}</h3>
      <div className="p-3 pt-2">
        <PriceTag price={dish.price} />
      </div>
    </Link>
  );
}
