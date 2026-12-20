import { UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';

type Props = {
  /** Фото с mado.uz; null — фото нет */
  src: string | null;
  alt: string;
  /** Размеры и скругление контейнера: он фиксирует место, поэтому вёрстка не прыгает */
  className?: string;
  /** Классы самой картинки или заглушки (например, анимация при наведении) */
  mediaClassName?: string;
  iconClassName?: string;
  /** Главное фото экрана: грузить сразу, а не лениво */
  eager?: boolean;
};

/** Фото блюда или категории. Нет фото или оно не загрузилось — спокойная заглушка с иконкой. */
export default function ProductImage({
  src,
  alt,
  className = '',
  mediaClassName = '',
  iconClassName = 'h-12 w-12',
  eager = false,
}: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const shown = src && src !== failed ? src : null;

  return (
    <div className={`overflow-hidden bg-cocoa-100 ${className}`}>
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element -- фото отдаёт mado.uz со своим кэшем
        <img
          key={shown}
          src={shown}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(shown)}
          className={`h-full w-full object-cover ${mediaClassName}`}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-cocoa-100 to-cocoa-300 text-cocoa-600 ${mediaClassName}`}
        >
          <UtensilsCrossed className={iconClassName} strokeWidth={1.4} />
        </div>
      )}
    </div>
  );
}
