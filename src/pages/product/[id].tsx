import { PackageOpen } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';

import AppHeader from '@/components/AppHeader';
import DishBadges from '@/components/DishBadges';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import PriceTag from '@/components/PriceTag';
import ProductCard from '@/components/ProductCard';
import ProductImage from '@/components/ProductImage';
import Section from '@/components/Section';
import { useLang } from '@/context/lang';
import { useMenu } from '@/context/menu';
import { findCategory, findDish, parseId } from '@/lib/menu';

/** Карточка блюда: /product/34, где 34 — id блюда в админке сайта. */
export default function ProductPage() {
  const { lang, t } = useLang();
  const menu = useMenu();
  const router = useRouter();
  if (!router.isReady) return null;

  const id = parseId(router.query.id);
  const dish = id === null ? undefined : findDish(menu, id);

  // Блюдо могли снять с публикации, а ссылка осталась
  if (!dish) {
    return (
      <Layout title={t('dish_not_found')}>
        <AppHeader back title={t('menu')} />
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
  const related = menu.dishes.filter((d) => d.categoryId === dish.categoryId && d.id !== dish.id).slice(0, 8);

  return (
    <Layout title={name}>
      <AppHeader back title={category?.title[lang] ?? t('menu')} />

      <div className="relative aspect-square overflow-hidden rounded-[28px] shadow-card">
        {/* key: при переходе к другому блюду сбрасываем неудачную загрузку фото */}
        <ProductImage key={dish.id} src={dish.image} alt={name} className="h-full w-full" iconClassName="h-24 w-24" eager />
      </div>

      <div className="pt-5">
        {category && (
          <Link href={`/catalog/${category.id}`} className="text-[12px] font-bold uppercase tracking-widest text-rust">
            {category.title[lang]}
          </Link>
        )}
        <h1 className="pt-1 text-2xl font-extrabold leading-tight">{name}</h1>
        <div className="pt-3">
          <PriceTag price={dish.price} size="lg" />
        </div>
        <div className="pt-3">
          <DishBadges dish={dish} />
        </div>
      </div>

      {desc && (
        <div className="mt-4 rounded-3xl bg-white p-4 shadow-card">
          <h2 className="pb-2 font-bold">{t('description')}</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-cocoa-600">{desc}</p>
        </div>
      )}

      {related.length > 0 && (
        <Section title={t('related')}>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {related.map((d) => (
              <ProductCard key={d.id} dish={d} className="w-44 shrink-0" />
            ))}
          </div>
        </Section>
      )}
    </Layout>
  );
}
