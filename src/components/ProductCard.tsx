import Link from 'next/link';

import { useLang } from '@/context/lang';
import type { Product } from '@/data/catalog';

import PriceTag from './PriceTag';
import ProductImage from './ProductImage';

type Props = { product: Product; className?: string };

/** Карточка блюда в меню: фото, название и цена. */
export default function ProductCard({ product, className = '' }: Props) {
  const { lang } = useLang();
  const name = product.name[lang];

  return (
    <Link
      href={`/product/${product.id}`}
      className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-card transition active:opacity-80 ${className}`}
    >
      <div className="relative aspect-square overflow-hidden">
        <ProductImage
          productId={product.id}
          alt={name}
          className="h-full w-full"
          mediaClassName="transition duration-300 group-hover:scale-105"
        />
      </div>
      <h3 className="line-clamp-2 min-h-[2.5rem] px-3 pt-3 text-[13px] font-semibold leading-tight">{name}</h3>
      <div className="p-3 pt-2">
        <PriceTag product={product} />
      </div>
    </Link>
  );
}
