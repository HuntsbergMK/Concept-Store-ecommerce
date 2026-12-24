import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '../i18n';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

interface LookSummary {
  id: number;
  name: string;
  slug: string;
  caption: string | null;
  image_path: string | null;
  is_active: number;
  sort_order: number;
  product_count: number;
}

/**
 * Editorial lookbook: alternating full-width image/copy rows, DB-backed
 * via GET /api/lookbook. Cover images come from look.image_path (a relative
 * uploads/ path served from the API origin); when NULL a neutral placeholder
 * is rendered instead of a broken image.
 */
export function LookbookPage() {
  const { t, lang } = useI18n();
  const [looks, setLooks] = useState<LookSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/lookbook`, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: { ok?: boolean; data?: { looks?: LookSummary[] } }) => {
        if (!cancelled) setLooks(json.data?.looks ?? []);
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

  return (
    <div>
      <header className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('lookbook.eyebrow')}</p>
        <h1 className="mt-2 font-display text-4xl font-bold">{t('lookbook.title')}</h1>
        <p className="mt-3 max-w-2xl text-stone-500">{t('lookbook.subtitle')}</p>
      </header>

      {error ? (
        <div className="py-16 text-center">
          <p className="text-stone-500">{error}</p>
        </div>
      ) : loading ? (
        <p className="py-16 text-center text-stone-500">{t('common.loading')}</p>
      ) : (
        <div className="space-y-0">
          {looks.map((look, i) => {
            const flipped = i % 2 === 1;
            // image_path is a relative uploads/ path served from the site root (see api/router.php /uploads/* rewrite).
            const cover = look.image_path
              ? (look.image_path.startsWith('http')
                  ? look.image_path
                  : `/uploads/${look.image_path.replace(/^\/?uploads\//, '')}`)
              : null;
            return (
              <section
                key={look.id}
                className="grid items-center gap-0 lg:grid-cols-2"
                aria-labelledby={`look-${look.slug}`}
              >
                <div className={`aspect-[4/3] overflow-hidden bg-stone-100 ${flipped ? 'lg:order-2' : ''}`}>
                  {cover ? (
                    <img
                      src={cover}
                      alt={look.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-stone-200 text-stone-400">
                      <ArrowRight className="h-10 w-10" aria-hidden />
                    </div>
                  )}
                </div>
                <div
                  className={`flex flex-col justify-center gap-3 px-6 py-12 lg:px-16 ${flipped ? 'lg:order-1' : ''} ${
                    i % 2 === 0 ? 'bg-surface' : 'bg-stone-band band-texture'
                  }`}
                >
                  <h2 id={`look-${look.slug}`} className="font-display text-2xl font-bold lg:text-3xl">
                    {look.name}
                  </h2>
                  {look.caption && (
                    <p className="max-w-md leading-relaxed text-stone-500">{look.caption}</p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <a
                      href={`#/catalog?look=${encodeURIComponent(look.slug)}`}
                      className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent"
                    >
                      {t('lookbook.shopLook')}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </a>
                    <span className="text-xs text-stone-400">
                      {lang === 'mk'
                        ? `${look.product_count} производи`
                        : `${look.product_count} ${look.product_count === 1 ? 'product' : 'products'}`}
                    </span>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}