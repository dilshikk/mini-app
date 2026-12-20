import { translate, type L10n, type Lang, type TKey } from '@/lib/i18n';

export type ArtKind = 'cup-dome' | 'cup-paper' | 'container' | 'bowl' | 'straw' | 'bag';

export interface Product {
  id: string;
  category: string;
  name: L10n;
  desc: L10n;
  volume?: string;
  /** Цена за упаковку, сум */
  price: number;
  oldPrice?: number;
  /** Штук в упаковке */
  packSize: number;
  /** Остаток в упаковках */
  stock: number;
  /** Положите фото в /public/products и укажите путь: '/products/xxx.jpg' */
  image?: string;
  /** Иллюстрация-заглушка, пока нет фото */
  art: ArtKind;
  tone: string;
  popular?: boolean;
  collections?: string[];
}

export interface Category {
  slug: string;
  title: L10n;
  from: string;
  to: string;
  art: ArtKind;
}

export const categories: Category[] = [
  { slug: 'plastic-cups', title: { ru: 'Пластиковые стаканы', uz: 'Plastik stakanlar' }, from: '#cbbba9', to: '#7a6350', art: 'cup-dome' },
  { slug: 'paper-cups', title: { ru: 'Бумажные стаканы', uz: 'Qog‘oz stakanlar' }, from: '#d9b88f', to: '#8a5f3a', art: 'cup-paper' },
  { slug: 'plastic-containers', title: { ru: 'Пластиковые контейнеры', uz: 'Plastik konteynerlar' }, from: '#d4a98a', to: '#6e4630', art: 'container' },
  { slug: 'straws', title: { ru: 'Трубочки и приборы', uz: 'Naychalar va asboblar' }, from: '#d8c3a0', to: '#7d6440', art: 'straw' },
  { slug: 'bags', title: { ru: 'Пакеты и упаковка', uz: 'Paketlar va qadoqlar' }, from: '#d6b48a', to: '#85592f', art: 'bag' },
];

export const collections: Record<string, { title: L10n }> = {
  'tez-va-oson': { title: { ru: 'TEZ VA OSON BUYURTMA', uz: 'TEZ VA OSON BUYURTMA' } },
};

export const products: Product[] = [
  {
    id: 'matte-700', category: 'plastic-cups', collections: ['tez-va-oson'],
    name: { ru: 'Матовые стаканы для мохито (700 мл)', uz: 'Mojito uchun xira stakanlar (700 ml)' },
    desc: { ru: 'Матовые пластиковые стаканы с купольной крышкой, предназначенные для холодных напитков.', uz: 'Sovuq ichimliklar uchun gumbazsimon qopqoqli xira plastik stakanlar.' },
    volume: '700', price: 280000, packSize: 200, stock: 64000, art: 'cup-dome', tone: '#dcc3a6',
  },
  {
    id: 'gloss-500', category: 'plastic-cups', collections: ['tez-va-oson'],
    name: { ru: 'Глянцевые стаканы для мохито (500 мл)', uz: 'Mojito uchun yaltiroq stakanlar (500 ml)' },
    desc: { ru: 'Глянцевые прозрачные стаканы с купольной крышкой для коктейлей и лимонадов.', uz: 'Kokteyl va limonadlar uchun gumbazsimon qopqoqli yaltiroq shaffof stakanlar.' },
    volume: '500', price: 600000, packSize: 500, stock: 48000, art: 'cup-dome', tone: '#d7c4ae',
  },
  {
    id: 'half-matte-700', category: 'plastic-cups', collections: ['tez-va-oson'], popular: true,
    name: { ru: '50% матовые стаканы для мохито (700 мл)', uz: 'Mojito uchun 50% xira stakanlar (700 ml)' },
    desc: { ru: '50% матовые пластиковые стаканы с купольной крышкой, предназначенные для холодных напитков.', uz: 'Sovuq ichimliklar uchun gumbazsimon qopqoqli 50% xira plastik stakanlar.' },
    volume: '700', price: 280000, packSize: 200, stock: 90000, art: 'cup-dome', tone: '#d9c9b3',
  },
  {
    id: 'half-matte-500', category: 'plastic-cups', collections: ['tez-va-oson'],
    name: { ru: '50% матовые стаканы для мохито (500 мл)', uz: 'Mojito uchun 50% xira stakanlar (500 ml)' },
    desc: { ru: '50% матовые пластиковые стаканы с купольной крышкой для холодных напитков.', uz: 'Sovuq ichimliklar uchun gumbazsimon qopqoqli 50% xira plastik stakanlar.' },
    volume: '500', price: 360000, packSize: 300, stock: 52000, art: 'cup-dome', tone: '#d6c6b0',
  },
  {
    id: 'pet-500', category: 'plastic-cups', popular: true,
    name: { ru: 'Пластиковые стаканы ПЭТ (500 мл)', uz: 'PET plastik stakanlar (500 ml)' },
    desc: { ru: 'Прозрачные стаканы из ПЭТ для смузи, айс-кофе и холодных коктейлей.', uz: 'Smuzi, muzli kofe va sovuq kokteyllar uchun shaffof PET stakanlar.' },
    volume: '500', price: 190000, oldPrice: 220000, packSize: 200, stock: 31000, art: 'cup-dome', tone: '#d3c1ab',
  },
  {
    id: 'pet-300', category: 'plastic-cups',
    name: { ru: 'Пластиковые стаканы ПЭТ (300 мл)', uz: 'PET plastik stakanlar (300 ml)' },
    desc: { ru: 'Компактные прозрачные стаканы из ПЭТ для холодных напитков и десертов.', uz: 'Sovuq ichimliklar va desertlar uchun ixcham shaffof PET stakanlar.' },
    volume: '300', price: 150000, packSize: 200, stock: 27000, art: 'cup-dome', tone: '#dac7b0',
  },
  {
    id: 'corrugated-330', category: 'paper-cups', popular: true,
    name: { ru: 'Стакан гофрированный (330 мл)', uz: 'Gofrirlangan stakan (330 ml)' },
    desc: { ru: 'Бумажный стакан с гофрированной стенкой: не обжигает руку, держит тепло.', uz: 'Gofrirlangan devorli qog‘oz stakan: qo‘lni kuydirmaydi, issiqni saqlaydi.' },
    volume: '330', price: 125000, packSize: 100, stock: 22000, art: 'cup-paper', tone: '#dcd6cf',
  },
  {
    id: 'corrugated-250', category: 'paper-cups',
    name: { ru: 'Стакан гофрированный (250 мл)', uz: 'Gofrirlangan stakan (250 ml)' },
    desc: { ru: 'Гофрированный бумажный стакан для кофе и чая.', uz: 'Kofe va choy uchun gofrirlangan qog‘oz stakan.' },
    volume: '250', price: 115000, packSize: 100, stock: 18000, art: 'cup-paper', tone: '#dcd6cf',
  },
  {
    id: 'ice-cream-160', category: 'paper-cups', popular: true,
    name: { ru: 'Бумажные стаканчики для мороженого (160 гр)', uz: 'Muzqaymoq uchun qog‘oz stakanchalar (160 gr)' },
    desc: { ru: 'Бумажные стаканчики с ярким принтом для мороженого и десертов.', uz: 'Muzqaymoq va desertlar uchun yorqin naqshli qog‘oz stakanchalar.' },
    volume: '160 гр', price: 140000, packSize: 500, stock: 40000, art: 'cup-paper', tone: '#d8c8b6',
  },
  {
    id: 'red-paper-250', category: 'paper-cups',
    name: { ru: 'Бумажные стаканы красные (250 мл)', uz: 'Qizil qog‘oz stakanlar (250 ml)' },
    desc: { ru: 'Однослойные красные бумажные стаканы для горячих и холодных напитков.', uz: 'Issiq va sovuq ichimliklar uchun bir qavatli qizil qog‘oz stakanlar.' },
    volume: '250', price: 130000, packSize: 100, stock: 26000, art: 'cup-paper', tone: '#ddd9e0',
  },
  {
    id: 'container-sushi', category: 'plastic-containers', popular: true,
    name: { ru: 'Контейнер прямоугольный с прозрачной крышкой (750 мл)', uz: 'Shaffof qopqoqli to‘rtburchak konteyner (750 ml)' },
    desc: { ru: 'Чёрный контейнер с прозрачной крышкой для суши, роллов и горячих блюд.', uz: 'Sushi, rolllar va issiq taomlar uchun shaffof qopqoqli qora konteyner.' },
    volume: '750', price: 565000, packSize: 240, stock: 9000, art: 'container', tone: '#ecc9ae',
  },
  {
    id: 'container-5', category: 'plastic-containers',
    name: { ru: 'Контейнер прямоугольный с пятью отделениями', uz: 'Besh bo‘limli to‘rtburchak konteyner' },
    desc: { ru: 'Пятисекционный контейнер для комплексных обедов и доставки.', uz: 'Kompleks tushlik va yetkazib berish uchun besh bo‘limli konteyner.' },
    price: 560000, packSize: 200, stock: 7000, art: 'container', tone: '#e4c1a3',
  },
  {
    id: 'soup-bowl', category: 'plastic-containers',
    name: { ru: 'Супница с крышкой (500 мл)', uz: 'Qopqoqli sho‘rva idishi (500 ml)' },
    desc: { ru: 'Круглая чёрная супница с прозрачной крышкой для супов и горячего.', uz: 'Sho‘rva va issiq taomlar uchun shaffof qopqoqli yumaloq qora idish.' },
    volume: '500', price: 340000, packSize: 300, stock: 11000, art: 'bowl', tone: '#e2b99b',
  },
  {
    id: 'container-2', category: 'plastic-containers',
    name: { ru: 'Контейнер двухсекционный с крышкой', uz: 'Qopqoqli ikki bo‘limli konteyner' },
    desc: { ru: 'Двухсекционный контейнер с плотной крышкой для горячих блюд и гарниров.', uz: 'Issiq taomlar va garnirlar uchun zich qopqoqli ikki bo‘limli konteyner.' },
    price: 310000, packSize: 200, stock: 8000, art: 'container', tone: '#e3bd9f',
  },
  {
    id: 'paper-straws', category: 'straws',
    name: { ru: 'Бумажные трубочки (200 мм)', uz: 'Qog‘oz naychalar (200 mm)' },
    desc: { ru: 'Экологичные бумажные трубочки для коктейлей и лимонадов.', uz: 'Kokteyl va limonadlar uchun ekologik qog‘oz naychalar.' },
    price: 85000, packSize: 1000, stock: 30000, art: 'straw', tone: '#e0cfb4',
  },
  {
    id: 'kraft-bag', category: 'bags',
    name: { ru: 'Крафт-пакет с плоскими ручками', uz: 'Yassi dastali kraft paket' },
    desc: { ru: 'Прочный крафтовый пакет для еды навынос и подарков.', uz: 'Olib ketiladigan ovqat va sovg‘alar uchun mustahkam kraft paket.' },
    price: 175000, packSize: 250, stock: 14000, art: 'bag', tone: '#e2c8a4',
  },
];

export const getProduct = (id: string) => products.find((p) => p.id === id);

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);

/** Все адреса списков: акции, категории и подборки. */
export const LIST_SLUGS: string[] = ['sale', ...categories.map((c) => c.slug), ...Object.keys(collections)];

export function productsFor(slug: string): Product[] {
  if (slug === 'all') return products;
  if (slug === 'sale') return products.filter((p) => p.oldPrice);
  if (collections[slug]) return products.filter((p) => p.collections?.includes(slug));
  return products.filter((p) => p.category === slug);
}

export function listTitle(slug: string, lang: Lang): string {
  if (slug === 'sale') return translate(lang, 'sale');
  if (collections[slug]) return collections[slug].title[lang];
  return getCategory(slug)?.title[lang] ?? translate(lang, 'catalog');
}

export function searchProducts(q: string): Product[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return products.filter(
    (p) =>
      p.name.ru.toLowerCase().includes(s) ||
      p.name.uz.toLowerCase().includes(s) ||
      p.desc.ru.toLowerCase().includes(s) ||
      p.desc.uz.toLowerCase().includes(s),
  );
}

export const discountPercent = (p: Product) =>
  p.oldPrice ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;

/** Строки характеристик: объём, фасовка и (если делится нацело) расчёт суммы. */
export function productSpecs(p: Product, lang: Lang, fmt: (n: number) => string): Array<{ label: string; value: string }> {
  const tr = (k: TKey) => translate(lang, k);
  const rows: Array<{ label: string; value: string }> = [];
  if (p.volume) {
    const v = /[а-яa-z]/i.test(p.volume) ? p.volume : `${p.volume} ${lang === 'uz' ? 'ml' : 'мл'}`;
    rows.push({ label: tr('volume'), value: v });
  }
  // Фасовка и расчёт — только для товаров, которые продаются упаковками; у блюд (1 шт) строк нет
  if (p.packSize > 1) {
    rows.push({ label: tr('in_pack'), value: `${p.packSize} ${tr('pcs')}` });
    rows.push({ label: tr('unit_price'), value: `${fmt(p.price / p.packSize)} ${tr('sum')}` });
    if (p.price % p.packSize === 0) {
      rows.push({
        label: tr('amount'),
        value: `${fmt(p.price / p.packSize)} × ${p.packSize} = ${fmt(p.price)} ${tr('sum')}`,
      });
    }
  }
  return rows;
}
