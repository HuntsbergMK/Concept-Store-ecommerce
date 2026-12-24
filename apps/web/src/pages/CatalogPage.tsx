import { useEffect, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../i18n';
import * as api from '../services/api';
import { ProductGrid } from '../components/ProductGrid';
import { navigate } from '../router';
import type { Category, Look, ProductSummary } from '../types';
import type { AdminCollection } from '../services/api';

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
  const [query, setQuery] = useState(initialQuery ?? '');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);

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
        setItems(res.items);
        setPages(res.pages);
        setTotal(res.total);
        setPage(res.page);
      })
      .catch(() => {
        if (!alive) return;
        setItems([]);
        setTotal(0);
        setPages(1);
        setError(t('common.error'));
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, activeCollection, activeLook, query, newOnly, page]);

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

      {/* Filters control */}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          aria-controls="catalog-filters"
          className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-1.5 text-sm font-medium text-stone-700 hover:border-accent"
        >
          {filtersOpen ? t('catalog.hideFilters') : t('catalog.showFilters')}
          <ChevronDown className={`h-4 w-4 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      </div>

      {filtersOpen && (
        <div id="catalog-filters" className="mt-3 space-y-2">
          {/* Category dropdown */}
          <div className="rounded-lg border border-stone-200 bg-white">
            <button
              type="button"
              onClick={() => setCategoryOpen((v) => !v)}
              aria-expanded={categoryOpen}
              aria-controls="catalog-category-options"
              className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-stone-800"
            >
              <span>
                {t('catalog.filters')} — {t('category.filter')}
                {active !== undefined && (
                  <span className="ml-1 text-accent">
                    ({categories.find((c) => c.id === active)?.name ?? ''})
                  </span>
                )}
              </span>
              <ChevronDown className={`h-4 w-4 transition-transform ${categoryOpen ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {categoryOpen && (
              <div id="catalog-category-options" className="flex flex-wrap gap-2 border-t border-stone-200 px-4 py-3">
                <button
                  type="button"
                  onClick={() => {
                    setActive(undefined);
                    setPage(1);
                  }}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                    active === undefined ? 'bg-brand text-white' : 'border border-stone-300 hover:border-accent'
                  }`}
                  aria-current={active === undefined ? 'page' : undefined}
                >
                  {t('category.all')}
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActive(active === c.id ? undefined : c.id);
                      setPage(1);
                    }}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                      active === c.id ? 'bg-brand text-white' : 'border border-stone-300 hover:border-accent'
                    }`}
                    aria-current={active === c.id ? 'page' : undefined}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Collection dropdown */}
          {collections.length > 0 && (
            <div className="rounded-lg border border-stone-200 bg-white">
              <button
                type="button"
                onClick={() => setCollectionOpen((v) => !v)}
                aria-expanded={collectionOpen}
                aria-controls="catalog-collection-options"
                className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-stone-800"
              >
                <span>
                  {t('collection.filter')}
                  {activeCollection !== undefined && (
                    <span className="ml-1 text-accent">
                      ({collections.find((col) => col.id === activeCollection)?.name ?? ''})
                    </span>
                  )}
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${collectionOpen ? 'rotate-180' : ''}`} aria-hidden />
              </button>
              {collectionOpen && (
                <div id="catalog-collection-options" className="flex flex-wrap gap-2 border-t border-stone-200 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCollection(undefined);
                      setPage(1);
                    }}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                      activeCollection === undefined ? 'bg-brand text-white' : 'border border-stone-300 hover:border-accent'
                    }`}
                    aria-current={activeCollection === undefined ? 'page' : undefined}
                  >
                    {t('collections.label')}
                  </button>
                  {collections.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        setActiveCollection(activeCollection === col.id ? undefined : col.id);
                        setPage(1);
                      }}
                      className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                        activeCollection === col.id ? 'bg-brand text-white' : 'border border-stone-300 hover:border-accent'
                      }`}
                      aria-current={activeCollection === col.id ? 'page' : undefined}
                    >
                      {col.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Look chips */}
          {looks.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={t('lookbook.filter')}>
              <button
                type="button"
                onClick={() => {
                  setActiveLook(undefined);
                  setPage(1);
                }}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                  activeLook === undefined ? 'bg-brand text-white' : 'border border-stone-300 hover:border-accent'
                }`}
                aria-current={activeLook === undefined ? 'page' : undefined}
              >
                {t('lookbook.title')}
              </button>
              {looks.map((look) => (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => {
                    setActiveLook(activeLook === look.id ? undefined : look.id);
                    setPage(1);
                  }}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                    activeLook === look.id ? 'bg-brand text-white' : 'border border-stone-300 hover:border-accent'
                  }`}
                  aria-current={activeLook === look.id ? 'page' : undefined}
                >
                  {look.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search + result count */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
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
        <p className="text-sm text-stone-500" aria-live="polite">
          {t('category.results', { count: total })}
        </p>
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