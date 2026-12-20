import { useLang } from '@/context/lang';
import { formatSum } from '@/lib/format';

type Props = { price: number; size?: 'sm' | 'lg'; className?: string };

export default function PriceTag({ price, size = 'sm', className = '' }: Props) {
  const { lang } = useLang();
  return (
    <span className={`${size === 'lg' ? 'text-xl' : 'text-[13px]'} whitespace-nowrap font-bold ${className}`}>
      {formatSum(price, lang)}
    </span>
  );
}
