import { useState } from 'react';

import { getCategory, getProduct } from '@/data/catalog';
import { productImageSources, shopPhotoOf, type ProductPhoto } from '@/lib/product-photos';

import ProductArt from './ProductArt';

const FALLBACK_TONE = '#efe6dc';

type Props = {
  productId: string;
  alt: string;
  /** Фото из админки. Не указано — берётся список магазина из /api/catalog */
  photo?: ProductPhoto | null;
  /** Размеры и скругление контейнера: он фиксирует место, поэтому вёрстка не прыгает */
  className?: string;
  /** Классы самой картинки или заглушки (например, анимация при наведении) */
  mediaClassName?: string;
  iconClassName?: string;
  /** Главное фото экрана: грузить сразу, а не лениво */
  eager?: boolean;
};

/**
 * Картинка товара для магазина и админки: фото из админки → image из каталога →
 * иллюстрация-заглушка. Пока фото грузится, виден фон tone; если адрес не загрузился,
 * тихо пробуем следующий.
 */
export default function ProductImage({
  productId,
  alt,
  photo,
  className = '',
  mediaClassName = '',
  iconClassName,
  eager = false,
}: Props) {
  const product = getProduct(productId);
  // Адреса, которые не загрузились. После замены фото адрес новый (?v=), и его пробуем снова
  const [failed, setFailed] = useState<readonly string[]>([]);
  const sources = productImageSources(photo === undefined ? shopPhotoOf(productId) : photo, product?.image);
  const src = sources.find((s) => !failed.includes(s));
  const tone = product?.tone ?? FALLBACK_TONE;
  const category = product ? getCategory(product.category) : undefined;

  return (
    <div className={`overflow-hidden ${className}`} style={{ backgroundColor: tone }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- фото отдаёт наш API с собственным кэшем
        <img
          key={src}
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed((list) => [...list, src])}
          className={`h-full w-full object-cover ${mediaClassName}`}
        />
      ) : product ? (
        <ProductArt
          art={product.art}
          from={category?.from ?? tone}
          to={category?.to ?? '#7a6350'}
          alt={alt}
          className={mediaClassName}
          iconClassName={iconClassName}
        />
      ) : null}
    </div>
  );
}
