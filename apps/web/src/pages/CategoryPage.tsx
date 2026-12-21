import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../i18n';
import * as api from '../services/api';
import { ProductGrid } from '../components/ProductGrid';
import { navigate } from '../router';
import type { Category, ProductSummary } from '../types';

interface CategoryPageProps {
  slug?: string;
}

type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'featured';

export function CategoryPage({ slug }: CategoryPageProps) {
  const { t } = useI18n();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>('newest');

  const activeCategory = categories.find((c) => c.slug === slug) ?? null;

  // Load category list once.
  useEffect(() => {
    api
      .getCategories()
      .then(setCategories)
      .catch(() => undefined);
  }, []);

  // Load products whenever category / page / sort changes.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const catId = activeCategory?.id ?? null;
    api
      .getProducts({ category: catId, page, per_page: 24 })
      .then((res) => {
        if (cancelled) return;
        let items = res.items;
        // Client-side sort (API sort params not in contract).
        if (sort === 'price_asc') items = [...items].sort((a, b) => a.price_minor - b.price_minor);
        else if (sort === 'price_desc') items = [...items].sort((a, b) => b.price_minor - a.price_minor);
        else if (sort === 'featured') items = [...items].sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
        setProducts(items);
        setPages(res.pages);
        setTotal(res.total);
        setPage(res.page);
      })
      .catch(() => {
        if (!cancelled) setError(t('common.error'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, page, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">
        {activeCategory ? activeCategory.name : t('category.all')}
      </h1>

      {/* Category filter chips */}
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={t('category.filter')}>
        <a
          href="#/category/"
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            !slug ? 'bg-brand text-white' : 'border border-stone-300 hover:border-accent'
          }`}
          aria-current={!slug ? 'page' : undefined}
        >
          {t('category.all')}
        </a>
        {categories.map((c) => (
          <a
            key={c.id}
            href={`#/category/${c.slug}`}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              c.slug === slug ? 'bg-brand text-white' : 'border border-stone-300 hover:border-accent'
            }`}
            aria-current={c.slug === slug ? 'page' : undefined}
          >
            {c.name}
          </a>
        ))}
      </div>

      {/* Sort + result count */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-500" aria-live="polite">
          {t('category.results', { count: total })}
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-sm text-stone-500">
            {t('category.sort')}:
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm focus:border-accent"
          >
            <option value="newest">{t('category.sortNewest')}</option>
            <option value="price_asc">{t('category.sortPriceAsc')}</option>
            <option value="price_desc">{t('category.sortPriceDesc')}</option>
            <option value="featured">{t('category.sortFeatured')}</option>
          </select>
        </div>
      </div>

      <div className="mt-6">
        {error ? (
          <div className="py-16 text-center">
            <p className="text-stone-500">{error}</p>
            <button
              type="button"
              onClick={() => navigate(`category/${slug ?? ''}`)}
              className="mt-4 rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-accent"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : (
          <ProductGrid products={products} loading={loading} />
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Pagination">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
            {t('category.prev')}
          </button>
          <span className="text-sm text-stone-500">
            {t('category.page', { current: page, total: pages })}
          </span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100 disabled:opacity-40"
          >
            {t('category.next')}
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}