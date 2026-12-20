import type { MenuDish } from '@/lib/menu';

import ProductCard from './ProductCard';

export default function ProductGrid({ dishes }: { dishes: MenuDish[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {dishes.map((dish) => (
        <ProductCard key={dish.id} dish={dish} />
      ))}
    </div>
  );
}
