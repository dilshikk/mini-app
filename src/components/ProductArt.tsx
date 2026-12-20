import { Coffee, CupSoda, Package, ShoppingBag, Soup, Utensils, type LucideIcon } from 'lucide-react';

import type { ArtKind } from '@/data/catalog';

const ICONS: Record<ArtKind, LucideIcon> = {
  'cup-dome': CupSoda,
  'cup-paper': Coffee,
  container: Package,
  bowl: Soup,
  straw: Utensils,
  bag: ShoppingBag,
};

type Props = {
  art: ArtKind;
  from: string;
  to: string;
  image?: string;
  alt: string;
  className?: string;
  iconClassName?: string;
};

/** Фото товара, а пока его нет — градиентная заглушка с иконкой. */
export default function ProductArt({ art, from, to, image, alt, className = '', iconClassName = 'h-14 w-14' }: Props) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />
    );
  }
  const Icon = ICONS[art];
  return (
    <div
      role="img"
      aria-label={alt}
      className={`flex h-full w-full items-center justify-center ${className}`}
      style={{ backgroundImage: `radial-gradient(circle at 30% 20%, ${from}, ${to})` }}
    >
      <Icon className={`text-white/90 drop-shadow ${iconClassName}`} strokeWidth={1.4} />
    </div>
  );
}
