import type { ProductPhoto } from '@/lib/product-photos';

import ProductImage from './ProductImage';

type Props = {
  productId: string;
  photo: ProductPhoto | null;
  alt: string;
  className?: string;
  iconClassName?: string;
};

/** Фото товара в админке: берётся из состояния админки, а не из списка магазина. */
export default function AdminProductThumb({ productId, photo, alt, className = '', iconClassName }: Props) {
  return <ProductImage productId={productId} photo={photo} alt={alt} className={className} iconClassName={iconClassName} />;
}
