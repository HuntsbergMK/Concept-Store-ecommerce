import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useI18n } from '../i18n';
import * as api from '../services/api';
import { ProductGrid } from '../components/ProductGrid';
import { navigate } from '../router';
import type { Category, Look, ProductSummary } from '../types';
import type { AdminCollection } from '../services/api';

/** A filter option with its (dynamic) facet count, resolved against the API response. */
interface FacetOption {
  id: number;
  label: string;
  count: number;
}

/**
 * One filter dimension rendered as a dropdown. The option list is driven by the
 * API's facet counts for the *currently active* selection, so every count updates
 * whenever another filter changes (e.g. choosing a category zeroes out the other
 * categories and re-weights the collection/look counts).
 */
function FilterDropdown({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string;
  allLabel: string;
  options: FacetOption[];
  value: number | undefined;
  onChange: (id: number | undefined) => void;
}) {
  return (
    <span className="relative inline-flex items-center">
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
        aria-label={label}
        className={`appearance-none rounded-full border py-1.5 pl-4 pr-9 text-sm font-medium transition-colors focus:border-accent focus:outline-none ${
          value !== undefined
            ? 'border-brand bg-brand text-white'
            : 'border-stone-100 text-stone-700 hover:bg-stone-200'
        }`}
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id} className="bg-white text-stone-900">
            {o.label} ({o.count})
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className={`pointer-events-none absolute right-3 h-3.5 w-3.5 ${
          value !== undefined ? 'text-white' : 'text-stone-400'
        }`}
      />
    </span>
  );
}

export function CatalogPage({
  newOnly = false,
  initialQuery,
  initialLook,
}: {
  newOnly?: boolean;
  initialQuery?: string;
  initialLook?: string;
}) {
  const { t } = useI18n();
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [looks, setLooks] = useState<Look[]>([]);
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [active, setActive] = useState<number | undefined>();
  const [activeCollection, setActiveCollection] = useState<number | undefined>();
  const [activeLook, setActiveLook] = useState<number | undefined>();
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc' | 'featured'>('newest');
  const [query, setQuery] = useState(initialQuery ?? '');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<api.FacetCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
    api
      .getCollections()
      .then((res) => setCollections(res.collections))
      .catch(() => setCollections([]));
    api
      .getLookbook()
      .then(setLooks)
      .catch(() => setLooks([]));
  }, []);

  // Reset filters when the route changes (e.g. #catalog -> #catalog/new?q=x).
  useEffect(() => {
    setQuery(initialQuery ?? '');
    setActive(undefined);
    setActiveCollection(undefined);
    setActiveLook(undefined);
    setSort('newest');
    setPage(1);
  }, [initialQuery, newOnly]);

  // Pre-select the look chip when arriving from a "Shop the Look" link (#catalog?look=<slug>).
  // Wait for the lookbook to load so the reset effect (same render pass) cannot clobber it.
  useEffect(() => {
    if (!initialLook || looks.length === 0) return;
    const match = looks.find((l) => l.slug === initialLook);
    if (match && activeLook !== match.id) setActiveLook(match.id);
  }, [initialLook, looks]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    const q = query.trim();
    api
      .getProducts({
        q: q === '' ? undefined : q,
        category: active,
        collection_id: activeCollection,
        look_id: activeLook,
        new: newOnly ? 1 : undefined,
        page,
        per_page: 24,
      })
      .then((res) => {
        if (!alive) return;
        let items = res.items;
        // Client-side sort (API sort params not in contract).
        if (sort === 'price_asc') items = [...items].sort((a, b) => a.price_minor - b.price_minor);
        else if (sort === 'price_desc') items = [...items].sort((a, b) => b.price_minor - a.price_minor);
        else if (sort === 'featured') items = [...items].sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
        setItems(items);
        setPages(res.pages);
        setTotal(res.total);
        setPage(res.page);
        setCounts(res.counts ?? null);
      })
      .catch(() => {
        if (!alive) return;
        setItems([]);
        setTotal(0);
        setPages(1);
        setCounts(null);
        setError(t('common.error'));
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, activeCollection, activeLook, query, newOnly, page, sort]);

  /**
   * Dropdown option lists merged from the static catalog lists and the API's
   * dynamic facet counts. Before the first response arrives, categories fall
   * back to their static product_count; collection/look counts start at 0.
   */
  const categoryOptions: FacetOption[] = useMemo(
    () =>
      categories.map((c) => {
        const facet = counts?.categories.find((x) => x.id === c.id);
        return { id: c.id, label: c.name, count: facet ? facet.count : (c.product_count ?? 0) };
      }),
    [categories, counts],
  );

  const collectionOptions: FacetOption[] = useMemo(
    () =>
      collections.map((col) => {
        const facet = counts?.collections.find((x) => x.id === col.id);
        return { id: col.id, label: col.name, count: facet ? facet.count : 0 };
      }),
    [collections, counts],
  );

  const lookOptions: FacetOption[] = useMemo(
    () =>
      looks.map((look) => {
        const facet = counts?.looks.find((x) => x.id === look.id);
        return { id: look.id, label: look.name, count: facet ? facet.count : 0 };
      }),
    [looks, counts],
  );

  const hasActiveFilters =
    active !== undefined || activeCollection !== undefined || activeLook !== undefined || query.trim() !== '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-3xl font-bold">
          {newOnly ? t('product.newArrivals') : t('catalog.title')}
        </h1>
        <p className="mt-2 max-w-xl text-stone-500">
          {newOnly ? t('catalog.subtitleNew') : t('catalog.subtitle')}
        </p>
      </header>

      {/* Filter bar — dropdowns with dynamic, selection-aware facet counts */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <FilterDropdown
          label={t('category.filter')}
          allLabel={t('category.all')}
          options={categoryOptions}
          value={active}
          onChange={(id) => {
            setActive(id);
            setPage(1);
          }}
        />
        {collections.length > 0 && (
          <FilterDropdown
            label={t('collection.filter')}
            allLabel={t('catalog.allCollections')}
            options={collectionOptions}
            value={activeCollection}
            onChange={(id) => {
              setActiveCollection(id);
              setPage(1);
            }}
          />
        )}
        {looks.length > 0 && (
          <FilterDropdown
            label={t('lookbook.filter')}
            allLabel={t('lookbook.all')}
            options={lookOptions}
            value={activeLook}
            onChange={(id) => {
              setActiveLook(id);
              setPage(1);
            }}
          />
        )}

        {/* Search */}
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder={t('category.searchPlaceholder')}
          aria-label={t('nav.search')}
          className="w-full max-w-xs rounded-full border border-stone-300 bg-white px-4 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent focus:outline-none"
        />

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setActive(undefined);
              setActiveCollection(undefined);
              setActiveLook(undefined);
              setQuery('');
              setSort('newest');
              setPage(1);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-500 hover:border-accent hover:text-brand"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            {t('common.clearAll')}
          </button>
        )}

        <div className="ml-auto flex items-center gap-3">
          <label htmlFor="catalog-sort" className="text-sm text-stone-500">
            {t('category.sort')}
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as 'newest' | 'price_asc' | 'price_desc' | 'featured');
              setPage(1);
            }}
            className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-700 focus:border-accent focus:outline-none"
          >
            <option value="newest">{t('category.sortNewest')}</option>
            <option value="price_asc">{t('category.sortPriceAsc')}</option>
            <option value="price_desc">{t('category.sortPriceDesc')}</option>
            <option value="featured">{t('category.sortFeatured')}</option>
          </select>
          <p className="text-sm text-stone-500" aria-live="polite">
            {t('category.results', { count: total })}
          </p>
        </div>
      </div>

      <div className="mt-6">
        {error ? (
          <div className="py-16 text-center">
            <p className="text-stone-500">{error}</p>
            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="mt-4 rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-accent"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : (
          <ProductGrid products={items} loading={loading} />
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