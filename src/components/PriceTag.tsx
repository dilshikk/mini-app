import { useLang } from '@/context/lang';
import { formatSum } from '@/lib/format';

type Props = { price: number; size?: 'sm' | 'lg' };

export default function PriceTag({ price, size = 'sm' }: Props) {
  const { lang } = useLang();
  return (
    <span className={size === 'lg' ? 'text-2xl font-extrabold' : 'text-[15px] font-extrabold'}>{formatSum(price, lang)}</span>
  );
}
