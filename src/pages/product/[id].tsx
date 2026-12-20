import { PackageOpen, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';

import AppHeader from '@/components/AppHeader';
import DishBadges from '@/components/DishBadges';
import DishLabel from '@/components/DishLabel';
import DishMiniCard from '@/components/DishMiniCard';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import PriceTag from '@/components/PriceTag';
import ProductImage from '@/components/ProductImage';
import Section from '@/components/Section';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { useBackButton } from '@/hooks/useBackButton';
import { useGoBack } from '@/hooks/useGoBack';
import { findCategory, findDish, groupOfCategory, parseId, type MenuDish } from '@/lib/menu';

const RELATED_COUNT = 8;

/** Карточка блюда: /product/34, где 34 — id блюда в админке сайта. */
export default function ProductPage() {
  const { lang, t } = useLang();
  const menu = useMenu();
  const router = useRouter();
  const goBack = useGoBack();
  // Нативная «Назад» в Telegram; крестик на фото — для обычного браузера и как привычный жест
  useBackButton(true);
  if (!router.isReady) return null;

  const id = parseId(router.query.id);
  const dish = id === null ? undefined : findDish(menu, id);

  // Блюдо могли снять с публикации, а ссылка осталась
  if (!dish) {
    return (
      <Layout title={t('dish_not_found')}>
        {/* Без back: нативную «Назад» уже включила эта страница */}
        <AppHeader title={t('menu')} />
        <EmptyState
          icon={PackageOpen}
          title={t('dish_not_found')}
          hint={t('dish_not_found_hint')}
          cta={{ href: '/catalog', label: t('go_menu') }}
        />
      </Layout>
    );
  }

  const category = findCategory(menu, dish.categoryId);
  const name = dish.name[lang];
  const desc = dish.desc[lang];

  // Сначала та же категория, потом остальной раздел
  const sameCategory = menu.dishes.filter((d) => d.categoryId === dish.categoryId && d.id !== dish.id);
  const group = groupOfCategory(menu, dish.categoryId);
  const groupIds = new Set(group?.categories.map((c) => c.id) ?? []);
  const sameGroup = menu.dishes.filter((d) => d.categoryId !== dish.categoryId && groupIds.has(d.categoryId));
  const related: MenuDish[] = [...sameCategory, ...sameGroup].slice(0, RELATED_COUNT);

  return (
    <Layout title={name}>
      <div className="relative -mx-4 aspect-[4/3] overflow-hidden sm:mx-0 sm:mt-4 sm:rounded-3xl">
        {/* key: при переходе к другому блюду сбрасываем неудачную загрузку фото */}
        <ProductImage key={dish.id} src={dish.image} alt={name} className="h-full w-full" iconClassName="h-20 w-20" eager />
        <DishLabel dish={dish} className="absolute left-4 top-4" />
        <button
          type="button"
          onClick={() => void goBack()}
          aria-label={t('close')}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-navy shadow-card backdrop-blur transition hover:bg-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="pt-5">
        {category && (
          <Link
            href={`/catalog/${category.id}`}
            className="text-[11px] font-semibold uppercase tracking-widest text-navy-400"
          >
            {category.title[lang]}
          </Link>
        )}
        <div className="flex items-start justify-between gap-3 pt-1">
          <h1 className="text-xl font-bold leading-tight">{name}</h1>
          <PriceTag price={dish.price} size="lg" className="shrink-0" />
        </div>
        {desc && <p className="whitespace-pre-line pt-3 text-sm leading-relaxed text-navy-600">{desc}</p>}
        <div className="pt-4">
          <DishBadges dish={dish} />
        </div>
      </div>

      {related.length > 0 && (
        <Section title={t('related')}>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {related.map((d) => (
              <DishMiniCard key={d.id} dish={d} />
            ))}
          </div>
        </Section>
      )}
    </Layout>
  );
}
