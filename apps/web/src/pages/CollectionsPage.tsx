import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import * as api from '../services/api';
import type { AdminCollection } from '../services/api';
import { useI18n } from '../i18n';

/**
 * Curated editorial drops, managed from the admin panel (collections table).
 * Collections are flat DB rows with no product link, so each card links
 * into the full catalog rather than a fixed query.
 */
export function CollectionsPage() {
  const { t } = useI18n();
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getCollections()
      .then((res) => {
        if (!cancelled) setCollections(res.collections ?? []);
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
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('collections.eyebrow')}</p>
        <h1 className="mt-2 font-display text-4xl font-bold">{t('collections.title')}</h1>
        <p className="mt-3 text-stone-500">{t('collections.subtitle')}</p>
      </header>

      {error ? (
        <div className="py-16 text-center">
          <p className="text-stone-500">{error}</p>
        </div>
      ) : loading ? (
        <p className="mt-10 text-stone-500">{t('common.loading')}</p>
      ) : (
        <div className="mt-10 grid gap-8 sm:grid-cols-2">
          {collections.map((c) => (
            <article key={c.id} className="group overflow-hidden rounded-xl border border-stone-200 bg-white">
              <a href="#/catalog" className="block aspect-[4/3] overflow-hidden bg-stone-100" aria-label={c.name}>
                {c.image_path ? (
                  <img
                    src={c.image_path}
                    alt={c.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-stone-300">
                    <ArrowRight className="h-10 w-10" aria-hidden />
                  </div>
                )}
              </a>
              <div className="p-6">
                <h2 className="font-display text-xl font-bold">{c.name}</h2>
                {c.description && (
                  <p className="mt-2 text-sm leading-relaxed text-stone-500">{c.description}</p>
                )}
                <a
                  href="#/catalog"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline"
                >
                  {t('collections.browse')}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}