import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { useI18n } from '../i18n';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

interface BrandSummary {
  id: number;
  name: string;
  slug: string;
  logo_path: string | null;
  image_path: string | null;
  description: string | null;
  is_active: number;
  sort_order: number;
}

/**
 * Editorial brands page: alternating full-width image/copy rows like the
 * lookbook, DB-backed via GET /api/brands. Each brand shows its logo
 * (overlaid on the copy side when available), a picture, and a multi-row
 * description. NULL images fall back to a neutral placeholder.
 */
export function BrandsPage() {
  const { t } = useI18n();
  const [brands, setBrands] = useState<BrandSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/brands`, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: { ok?: boolean; data?: { brands?: BrandSummary[] } }) => {
        if (!cancelled) setBrands(json.data?.brands ?? []);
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
  }, [t]);

  const cover = (path: string | null) =>
    path ? (path.startsWith('http') ? path : `/uploads/${path.replace(/^\/?uploads\//, '')}`) : null;

  return (
    <div>
      <header className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('brands.eyebrow')}</p>
        <h1 className="mt-2 font-display text-4xl font-bold">{t('brands.title')}</h1>
        <p className="mt-3 max-w-2xl text-stone-500">{t('brands.subtitle')}</p>
      </header>

      {error ? (
        <div className="py-16 text-center">
          <p className="text-stone-500">{error}</p>
        </div>
      ) : loading ? (
        <p className="py-16 text-center text-stone-500">{t('common.loading')}</p>
      ) : brands.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-stone-500">{t('brands.empty')}</p>
        </div>
      ) : (
        <div className="space-y-0">
          {brands.map((brand, i) => {
            const flipped = i % 2 === 1;
            const image = cover(brand.image_path);
            const logo = cover(brand.logo_path);
            return (
              <section
                key={brand.id}
                className="grid items-center gap-0 lg:grid-cols-2"
                aria-labelledby={`brand-${brand.slug}`}
              >
                <div className={`aspect-[4/3] overflow-hidden bg-stone-100 ${flipped ? 'lg:order-2' : ''}`}>
                  {image ? (
                    <img
                      src={image}
                      alt={brand.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-stone-200 text-stone-400">
                      <Award className="h-10 w-10" aria-hidden />
                    </div>
                  )}
                </div>
                <div
                  className={`flex flex-col justify-center gap-3 px-6 py-12 lg:px-16 ${flipped ? 'lg:order-1' : ''} ${
                    i % 2 === 0 ? 'bg-surface' : 'bg-stone-band band-texture'
                  }`}
                >
                  {logo && (
                    <img
                      src={logo}
                      alt={brand.name}
                      loading="lazy"
                      className="h-12 w-auto max-w-[180px] object-contain object-left"
                    />
                  )}
                  <h2 id={`brand-${brand.slug}`} className="font-display text-2xl font-bold lg:text-3xl">
                    {brand.name}
                  </h2>
                  {brand.description && (
                    <p className="max-w-md whitespace-pre-line leading-relaxed text-stone-500">
                      {brand.description}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}