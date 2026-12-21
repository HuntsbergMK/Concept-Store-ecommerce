import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '../i18n';
import * as api from '../services/api';
import { ProductGrid } from '../components/ProductGrid';
import type { Category, ProductSummary } from '../types';

export function HomePage() {
  const { t } = useI18n();
  const [featured, setFeatured] = useState<ProductSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [list, cats] = await Promise.all([
          api.getProducts({ page: 1, per_page: 8 }),
          api.getCategories(),
        ]);
        if (cancelled) return;
        setFeatured(list.items);
        setCategories(cats);
      } catch {
        if (!cancelled) setError(t('common.error'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-brand text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
            {t('hero.title')}
          </h1>
          <p className="mt-4 max-w-xl text-stone-300">{t('hero.subtitle')}</p>
          <a
            href="#/category/"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-700"
          >
            {t('hero.cta')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="home-cats">
          <h2 id="home-cats" className="mb-6 text-2xl font-bold">
            {t('nav.categories')}
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" role="list">
            {categories.map((c) => (
              <li key={c.id}>
                <a
                  href={`#/category/${c.slug}`}
                  className="block rounded-xl border border-stone-200 bg-white p-5 text-center font-semibold transition-colors hover:border-accent hover:text-accent"
                >
                  {c.name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Featured products */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="home-products">
        <div className="mb-6 flex items-center justify-between">
          <h2 id="home-products" className="text-2xl font-bold">
            {t('product.featured')}
          </h2>
          <a href="#/category/" className="text-sm font-semibold text-accent hover:underline">
            {t('hero.cta')} →
          </a>
        </div>
        {error ? (
          <div className="py-16 text-center">
            <p className="text-stone-500">{error}</p>
          </div>
        ) : (
          <ProductGrid products={featured} loading={loading} />
        )}
      </section>
    </div>
  );
}