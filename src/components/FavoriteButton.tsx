import { Heart } from 'lucide-react';

import { useFavorites } from '@/context/favorites';
import { useLang } from '@/context/lang';

type Props = { dishId: number; size?: 'sm' | 'lg'; className?: string };

/** Сердечко «В избранное» поверх фото блюда. */
export default function FavoriteButton({ dishId, size = 'sm', className = '' }: Props) {
  const { t } = useLang();
  const { has, toggle } = useFavorites();
  const active = has(dishId);
  const lg = size === 'lg';

  return (
    <button
      type="button"
      onClick={(e) => {
        // Кнопка лежит поверх ссылки на блюдо: не открываем карточку
        e.preventDefault();
        e.stopPropagation();
        toggle(dishId);
      }}
      aria-pressed={active}
      aria-label={active ? t('remove_favorite') : t('add_favorite')}
      className={`flex items-center justify-center rounded-full bg-white/90 text-navy shadow-card backdrop-blur transition hover:bg-white active:scale-90 ${
        lg ? 'h-10 w-10' : 'h-8 w-8'
      } ${className}`}
    >
      <Heart className={`${lg ? 'h-5 w-5' : 'h-4 w-4'} transition ${active ? 'fill-honey text-honey' : ''}`} />
    </button>
  );
}
