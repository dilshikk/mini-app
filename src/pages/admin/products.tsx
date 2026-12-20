import { ChevronDown, FolderPlus, Plus, Search, Tags } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import AdminProductTable from '@/components/AdminProductTable';
import AdminProductThumb from '@/components/AdminProductThumb';
import AdminState from '@/components/AdminState';
import AdminLogoutButton from '@/components/AdminLogoutButton';
import AppHeader from '@/components/AppHeader';
import CatalogBadges from '@/components/CatalogBadges';
import CustomCategoryForm from '@/components/CustomCategoryForm';
import CustomProductForm from '@/components/CustomProductForm';
import EmptyState from '@/components/EmptyState';
import Layout from '@/components/Layout';
import ProductEditor from '@/components/ProductEditor';
import ProductPhotoPanel from '@/components/ProductPhotoPanel';
import ProductTextForm from '@/components/ProductTextForm';
import { useLang } from '@/context/lang';
import { useAdminProducts } from '@/hooks/useAdmin';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import type { AdminCatalog, AdminCategory, AdminProduct, ProductSection } from '@/lib/admin-types';
import { applyOverrides } from '@/lib/catalog-overrides';
import { catalogText } from '@/lib/catalog-texts';
import { applyCustomCatalog, visibleCatalog } from '@/lib/custom-catalog';
import { formatNumber } from '@/lib/format';
import type { Lang } from '@/lib/i18n';
import type { ProductPhoto } from '@/lib/product-photos';
import { applyProductTexts } from '@/lib/product-texts';

type Panel = 'product' | 'category' | 'categories' | null;

const matches = (p: AdminProduct, q: string) =>
  (!q || p.id.includes(q) || p.name.ru.toLowerCase().includes(q) || p.name.uz.toLowerCase().includes(q));

/**
 * Блюда по категориям (из кода и свои, со скрытыми) с учётом поиска;
 * пустые категории пропускаются.
 */
function groupProducts(
  all: AdminProduct[],
  categories: AdminCategory[],
  rawQuery: string,
  lang: Lang,
): ProductSection[] {
  const q = rawQuery.trim().toLowerCase();
  return categories.flatMap((category) => {
    const products = all.filter((p) => p.category === category.slug && matches(p, q));
    const title = `${category.title[lang]}${category.hidden ? ` · ${catalogText('hidden', lang)}` : ''}`;
    return products.length > 0 ? [{ slug: category.slug, title, products }] : [];
  });
}

/** Сразу показать изменения в магазине на этом устройстве: свои товары (только видимые), цены и тексты. */
function syncShop(catalog: AdminCatalog): void {
  applyCustomCatalog(visibleCatalog(catalog.custom));
  applyOverrides(catalog.products.flatMap((p) => (p.override ? [{ productId: p.id, ...p.override }] : [])));
  applyProductTexts(catalog.products.flatMap((p) => (p.text?.override ? [{ productId: p.id, ...p.text.override }] : [])));
}

export default function AdminProductsPage() {
  const { t, lang } = useLang();
  const desktop = useIsDesktop();
  const { state, retry, update } = useAdminProducts();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null);

  const data = state.status === 'ok' ? state.data : null;
  const all = data?.products ?? [];
  const categories = data?.categories ?? [];
  const sections = groupProducts(all, categories, query, lang);
  const toggle = (id: string) => setOpen((current) => (current === id ? null : id));
  const togglePanel = (next: Panel) => setPanel((current) => (current === next ? null : next));

  const replace = (next: AdminCatalog) => {
    update(next);
    syncShop(next);
  };

  const onCatalog = (next: AdminCatalog) => {
    replace(next);
    setPanel((current) => (current === 'categories' ? current : null));
  };

  const onSaved = (saved: AdminProduct) => {
    if (data) replace({ ...data, products: data.products.map((p) => (p.id === saved.id ? saved : p)) });
  };

  const onPhoto = (productId: string, photo: ProductPhoto | null) => {
    if (data) update({ ...data, products: data.products.map((p) => (p.id === productId ? { ...p, photo } : p)) });
  };

  // Свой товар — полная форма (категория, фасовка, видимость); товар из кода — только название и описание
  const textForm = (p: AdminProduct): ReactNode => {
    if (p.custom) {
      return <CustomProductForm key={JSON.stringify(p.custom)} categories={categories} product={p.custom} onDone={onCatalog} />;
    }
    if (p.text) {
      // key сбрасывает поля после сохранения и «Как в каталоге»
      return <ProductTextForm key={JSON.stringify(p.text.override)} productId={p.id} text={p.text} onSaved={onSaved} />;
    }
    return null;
  };

  // Под фото: название и описание
  const details = (p: AdminProduct): ReactNode => textForm(p);

  const tools: Array<{ panel: Exclude<Panel, null>; label: string; Icon: typeof Plus }> = [
    { panel: 'product', label: catalogText('new_product', lang), Icon: Plus },
    { panel: 'category', label: catalogText('new_category', lang), Icon: FolderPlus },
    { panel: 'categories', label: catalogText('categories', lang), Icon: Tags },
  ];
  const ownCategories = categories.filter((c) => c.custom);
  const toolClass = (active: boolean) =>
    `flex shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl px-4 py-3 text-sm font-semibold shadow-card transition ${
      active ? 'bg-cocoa text-white' : 'bg-white text-cocoa'
    }`;

  return (
    <Layout title={t('admin_products')}>
      <AppHeader title={t('admin')} back />
      {state.status !== 'loading' && state.status !== 'ok' ? (
        <AdminState status={state.status} onRetry={retry} />
      ) : (
        <>
          <AdminLogoutButton className="mb-3 ml-auto flex w-fit" />
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="flex flex-1 items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-card lg:max-w-md">
              <Search className="h-4 w-4 shrink-0 text-cocoa-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('search_placeholder')}
                className="w-full bg-transparent text-[15px] outline-none"
              />
            </label>
            {data && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto">
                {tools.map(({ panel: p, label, Icon }) => (
                  <button key={p} type="button" onClick={() => togglePanel(p)} aria-pressed={panel === p} className={toolClass(panel === p)}>
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {data && panel && (
            <div className="mb-4 rounded-3xl bg-white p-4 shadow-card lg:max-w-3xl">
              {panel === 'product' && (
                <CustomProductForm categories={categories} onDone={onCatalog} onCancel={() => setPanel(null)} />
              )}
              {panel === 'category' && <CustomCategoryForm onDone={onCatalog} onCancel={() => setPanel(null)} />}
              {panel === 'categories' &&
                (ownCategories.length === 0 ? (
                  <p className="text-sm text-cocoa-500">{catalogText('no_custom_categories', lang)}</p>
                ) : (
                  <div className="divide-y divide-cocoa-100">
                    {ownCategories.map((c) => (
                      <div key={`${c.slug}:${JSON.stringify(c)}`} className="py-4 first:pt-0 last:pb-0">
                        <CustomCategoryForm category={c} onDone={onCatalog} />
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          )}

          {state.status === 'loading' ? (
            <div className="space-y-3">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[72px] animate-pulse rounded-3xl bg-white/60" />
              ))}
            </div>
          ) : sections.length === 0 ? (
            <EmptyState icon={Search} title={t('nothing_found')} hint={t('nothing_found_hint')} />
          ) : desktop ? (
            <AdminProductTable
              sections={sections}
              open={open}
              onToggle={toggle}
              onSaved={onSaved}
              onPhoto={onPhoto}
              details={details}
            />
          ) : (
            sections.map((section) => (
              <section key={section.slug} className="pb-4">
                <h2 className="pb-2 text-[13px] font-bold uppercase tracking-widest text-rust">{section.title}</h2>
                <div className="space-y-2">
                  {section.products.map((p) => (
                    <ProductRow
                      key={p.id}
                      product={p}
                      open={open === p.id}
                      onToggle={() => toggle(p.id)}
                      onSaved={onSaved}
                      onPhoto={(photo) => onPhoto(p.id, photo)}
                      details={open === p.id ? details(p) : null}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </>
      )}
    </Layout>
  );
}

type RowProps = {
  product: AdminProduct;
  open: boolean;
  onToggle: () => void;
  onSaved: (p: AdminProduct) => void;
  onPhoto: (photo: ProductPhoto | null) => void;
  details: ReactNode;
};

/** Карточка товара на телефоне и в Telegram. */
function ProductRow({ product, open, onToggle, onSaved, onPhoto, details }: RowProps) {
  const { lang, t } = useLang();
  const current = product.override ?? product.base;
  return (
    <div className="rounded-3xl bg-white p-4 shadow-card">
      <button type="button" onClick={onToggle} className="flex w-full cursor-pointer items-center gap-3 text-left">
        {/* Миниатюра: сразу видно, у каких товаров фото ещё нет */}
        <AdminProductThumb
          productId={product.id}
          photo={product.photo}
          alt={product.name[lang]}
          className="h-12 w-12 shrink-0 rounded-2xl"
          iconClassName="h-6 w-6"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">{product.name[lang]}</p>
          <p className="pt-1 text-[13px] text-cocoa-500">
            {formatNumber(current.price)} {t('sum')}
            {current.oldPrice !== null && <span className="pl-1 line-through">{formatNumber(current.oldPrice)}</span>}
          </p>
          {(product.custom || product.text?.override) && (
            <p className="flex flex-wrap gap-1 pt-1">
              <CatalogBadges product={product} />
            </p>
          )}
        </div>
        {product.override && (
          <span className="shrink-0 rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold text-cocoa">{t('edited')}</span>
        )}
        <ChevronDown className={`h-4 w-4 shrink-0 text-cocoa-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="space-y-3 pt-3">
          <ProductPhotoPanel product={product} onChange={onPhoto} />
          {/* key сбрасывает поля после сохранения */}
          <ProductEditor key={JSON.stringify(product.override)} product={product} onSaved={onSaved} />
          {details && <div className="border-t border-cocoa-100 pt-3">{details}</div>}
        </div>
      )}
    </div>
  );
}
