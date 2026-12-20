import { translate, type Lang } from './i18n';
import { groupKey, type CategoryGroup } from './menu';

/** Чипс-фильтр над списком блюд. key — 'all', id категории или ключ раздела. */
export type Chip = { key: string; href: string; label: string; icon?: 'heart' };

export const sectionHref = (group: CategoryGroup): string =>
  `/catalog?section=${encodeURIComponent(groupKey(group))}`;

export const groupTitle = (group: CategoryGroup, lang: Lang): string =>
  group.section ? group.section.title[lang] : translate(lang, 'other');

/** «Все» (весь раздел) и категории раздела. */
export function groupChips(group: CategoryGroup, lang: Lang): Chip[] {
  return [
    { key: 'all', href: sectionHref(group), label: translate(lang, 'all') },
    ...group.categories.map((c) => ({ key: String(c.id), href: `/catalog/${c.id}`, label: c.title[lang] })),
  ];
}
