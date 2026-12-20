import { useLang } from '@/context/lang';
import type { AdminProduct } from '@/lib/admin-types';
import { catalogText } from '@/lib/catalog-texts';

/**
 * Метки товара в админке: «Свой» и «Скрыт» у товаров, добавленных в админке (задача #6),
 * «Текст изменён» у товаров из каталога с правкой названия или описания (миграция 020).
 */
export default function CatalogBadges({ product }: { product: AdminProduct }) {
  const { lang } = useLang();
  if (product.text?.override) {
    return (
      <span className="shrink-0 rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold text-cocoa">
        {catalogText('text_edited', lang)}
      </span>
    );
  }
  if (!product.custom) return null;
  return (
    <>
      <span className="shrink-0 rounded-full bg-cocoa-100 px-2 py-0.5 text-[10px] font-bold text-cocoa-700">
        {catalogText('own', lang)}
      </span>
      {product.custom.hidden && (
        <span className="shrink-0 rounded-full bg-rust/10 px-2 py-0.5 text-[10px] font-bold text-rust">
          {catalogText('hidden', lang)}
        </span>
      )}
    </>
  );
}
