import { useLang } from '@/context/lang';
import { discountPercent, type Product } from '@/data/catalog';
import { formatNumber } from '@/lib/format';

type Props = { product: Product; size?: 'sm' | 'lg' };

export default function PriceTag({ product, size = 'sm' }: Props) {
  const { t } = useLang();
  const pct = discountPercent(product);
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className={size === 'lg' ? 'text-2xl font-extrabold' : 'text-[15px] font-extrabold'}>
          {formatNumber(product.price)} {t('sum')}
        </span>
        {product.oldPrice && (
          <span className="text-xs text-cocoa-400 line-through">{formatNumber(product.oldPrice)}</span>
        )}
        {pct > 0 && <span className="rounded-full bg-rust px-1.5 py-0.5 text-[10px] font-bold text-white">−{pct}%</span>}
      </div>
      {product.packSize > 1 && (
        <div className="text-[11px] text-cocoa-500">
          {t('per_pack')} ({product.packSize} {t('pcs')})
        </div>
      )}
    </div>
  );
}
