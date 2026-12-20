import { Boxes, type LucideIcon } from 'lucide-react';

import { translate, type L10n, type Lang, type TKey } from '@/lib/i18n';

/** Подпись раздела: ключ общего словаря или текст на двух языках */
export type AdminTabLabel = TKey | L10n;

/** Разделы админки. Сейчас один — меню (блюда и категории); боковое меню на компьютере (AdminSidebar). */
export const ADMIN_TABS: ReadonlyArray<{ href: string; label: AdminTabLabel; icon: LucideIcon }> = [
  { href: '/admin/products', label: { ru: 'Меню', uz: 'Menyu' }, icon: Boxes },
];

export const tabLabel = (label: AdminTabLabel, lang: Lang): string =>
  typeof label === 'string' ? translate(lang, label) : label[lang];

export const isAdminTabActive = (pathname: string, href: string): boolean => pathname === href;

/** Страницы админки — их можно открыть и в обычном браузере (вход по ссылке от бота). */
export const isAdminPath = (pathname: string): boolean => pathname === '/admin' || pathname.startsWith('/admin/');

export const ADMIN_LOGIN_PATH = '/admin/login';
