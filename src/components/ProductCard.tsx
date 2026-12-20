import Link from 'next/link';

import { useLang } from '@/context/lang';
import type { MenuDish } from '@/lib/menu';

import DishLabel from './DishLabel';
import FavoriteButton from './FavoriteButton';
import PriceTag from './PriceTag';
import ProductImage from './ProductImage';

type Props = { dish: MenuDish; className?: string };

/** Карточка блюда в сетке: фото с отметкой и сердечком, название и цена. */
export default function ProductCard({ dish, className = '' }: Props) {
  const { lang } = useLang();
  const name = dish.name[lang];

  return (
    // Сердечко — соседний элемент, а не внутри ссылки: кнопка внутри <a> недопустима
    <div className={`relative ${className}`}>
      <Link
        href={`/product/${dish.id}`}
        className="group flex h-full flex-col rounded-2xl border border-navy-200/70 bg-white p-1.5 transition hover:shadow-card active:opacity-80"
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
          <ProductImage
            src={dish.image}
            alt={name}
            className="h-full w-full"
            mediaClassName="transition duration-300 group-hover:scale-105"
          />
          <DishLabel dish={dish} className="absolute left-2 top-2" />
        </div>
        <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-2.5">
          <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug">{name}</h3>
          <div className="mt-auto pt-2">
            <PriceTag price={dish.price} />
          </div>
        </div>
      </Link>
      <FavoriteButton dishId={dish.id} className="absolute right-3 top-3" />
    </div>
  );
}
