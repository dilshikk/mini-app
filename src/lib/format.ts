import { translate, type Lang } from './i18n';

export const formatNumber = (n: number) =>
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');

export const formatSum = (n: number, lang: Lang) => `${formatNumber(n)} ${translate(lang, 'sum')}`;
