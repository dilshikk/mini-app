import Link from 'next/link';

import ProductImage from './ProductImage';

type Props = { href: string; title: string; subtitle: string; image: string | null };

/** Большая карточка раздела на главной: «Еда», «Напитки», «Десерты» с фото справа. */
export default function SectionCard({ href, title, subtitle, image }: Props) {
  return (
    <Link
      href={href}
      className="relative flex h-[88px] items-center overflow-hidden rounded-2xl bg-navy-100 transition active:scale-[0.99]"
    >
      <ProductImage src={image} alt="" className="absolute inset-y-0 right-0 w-[48%]" iconClassName="h-8 w-8" />
      {/* Плавный переход фото в фон карточки, чтобы текст читался */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[48%] bg-gradient-to-r from-navy-100 via-navy-100/40 to-transparent" />
      <div className="relative min-w-0 max-w-[60%] px-4">
        <h2 className="text-lg font-bold leading-tight">{title}</h2>
        <p className="truncate pt-0.5 text-xs text-navy-500">{subtitle}</p>
      </div>
    </Link>
  );
}
