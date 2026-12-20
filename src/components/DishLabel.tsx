import { useLang } from '@/context/lang';
import type { MenuDish } from '@/lib/menu';

/** Отметка на фото блюда: «Фирменное» или «Новинка». */
export default function DishLabel({ dish, className = '' }: { dish: MenuDish; className?: string }) {
  const { t } = useLang();
  const label = dish.isSignature ? t('signature') : dish.isNew ? t('new') : null;
  if (!label) return null;
  return (
    <span className={`rounded-full bg-honey px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm ${className}`}>
      {label}
    </span>
  );
}
