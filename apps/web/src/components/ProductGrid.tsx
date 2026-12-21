import { useI18n } from '../i18n';
import { ProductCard } from './ProductCard';
import type { ProductSummary } from '../types';

interface ProductGridProps {
  products: ProductSummary[];
  loading?: boolean;
}

export function ProductGrid({ products, loading }: ProductGridProps) {
  const { t } = useI18n();

  if (loading) {
    return (
      <div
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
        role="status"
        aria-label={t('common.loading')}
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="animate-pulse overflow-hidden rounded-xl border border-stone-200 bg-white">
            <div className="aspect-square bg-stone-200" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-3/4 rounded bg-stone-200" />
              <div className="h-3 w-1/2 rounded bg-stone-200" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg font-semibold">{t('category.noResults')}</p>
        <p className="mt-1 text-sm text-stone-500">{t('category.noResultsHint')}</p>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" role="list">
      {products.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}