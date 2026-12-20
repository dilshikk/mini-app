import { Flame, Leaf, Sparkles, Star, type LucideIcon } from 'lucide-react';

import { useLang } from '@/context/lang';
import type { MenuDish } from '@/lib/menu';

type Badge = { key: string; icon: LucideIcon; label: string };

/** Отметки блюда из админки сайта: фирменное, новинка, вегетарианское, острое. */
export default function DishBadges({ dish }: { dish: MenuDish }) {
  const { t } = useLang();
  const badges: Badge[] = [];
  if (dish.isSignature) badges.push({ key: 'signature', icon: Star, label: t('signature') });
  if (dish.isNew) badges.push({ key: 'new', icon: Sparkles, label: t('new') });
  if (dish.isVegetarian) badges.push({ key: 'veg', icon: Leaf, label: t('vegetarian') });
  if (dish.isSpicy) badges.push({ key: 'spicy', icon: Flame, label: t('spicy') });
  if (badges.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map(({ key, icon: Icon, label }) => (
        <span
          key={key}
          className="inline-flex items-center gap-1 rounded-full bg-navy-100 px-2.5 py-1 text-[11px] font-medium text-navy-700"
        >
          <Icon className="h-3 w-3" />
          {label}
        </span>
      ))}
    </div>
  );
}
