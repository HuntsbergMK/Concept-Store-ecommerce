import { useEffect, useState } from 'react';
import { ArrowRight, ImageIcon } from 'lucide-react';
import { useI18n } from '../i18n';
import * as api from '../services/api';
import { ProductGrid } from '../components/ProductGrid';
import type { Category, ProductSummary } from '../types';

const IMG = 'https://images.unsplash.com';
const HERO_IMG = `${IMG}/photo-1441986300917-64674bd600d8?w=2400&q=80&auto=format&fit=crop`;
const LOOKBOOK_1 = `${IMG}/photo-1483985988355-763728e1935b?w=1600&q=80&auto=format&fit=crop`;
const CAT_IMG = [
  `${IMG}/photo-1490481651871-ab68de25d43d?w=800&q=80&auto=format&fit=crop`,
  `${IMG}/photo-1526170375885-4d8ecf77b99f?w=800&q=80&auto=format&fit=crop`,
  `${IMG}/photo-1512820790803-83ca734da794?w=800&q=80&auto=format&fit=crop`,
  `${IMG}/photo-1490481651871-ab68de25d43d?w=800&q=80&auto=format&fit=crop`,
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hideBroken(e: React.SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  img.dataset.failed = 'true';
  img.style.display = 'none';
  const fallback = img.parentElement?.querySelector('[data-img-fallback]');
  if (fallback instanceof HTMLElement) fallback.style.display = 'flex';
}

/** Fixed aspect-ratio image with graceful fallback (no broken boxes, no layout shift). */
function SmartImage({
  src,
  alt,
  ratio = 'aspect-[3/4]',
  className = '',
}: {
  src: string | null | undefined;
  alt: string;
  ratio?: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-stone-100 ${ratio} ${className}`}>
      {!src && (
        <div data-img-fallback className="flex h-full w-full items-center justify-center text-stone-300">
          <ImageIcon className="h-10 w-10" aria-hidden />
        </div>
      )}
      {src && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={hideBroken}
          className="h-full w-full object-cover transition-transform duration-500"
        />
      )}
    </div>
  );
}

export function HomePage() {
  const { t } = useI18n();
  const [featured, setFeatured] = useState<ProductSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<'idle' | 'error' | 'done'>('idle');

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

  const submitNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setNewsletterState('error');
      return;
    }
    setNewsletterState('done');
    setEmail('');
  };

  return (
    <div className="bg-canvas">
      {/* Hero — full-bleed photography + dark scrim */}
      <section className="relative min-h-[70vh] overflow-hidden bg-charcoal text-white">
        <img
          src={HERO_IMG}
          alt=""
          aria-hidden
          onError={hideBroken}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/35 to-black/10" aria-hidden />
        <div className="relative mx-auto flex min-h-[70vh] max-w-7xl flex-col justify-end px-4 pb-16 pt-32 sm:px-6 sm:pb-24">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-soft">
            {t('hero.eyebrow')}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight tracking-tight sm:text-6xl">
            {t('hero.title')}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-stone-200">{t('hero.subtitle')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#/category/"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand"
            >
              {t('hero.ctaNewDrop')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
            <a
              href="#/lookbook"
              className="inline-flex items-center gap-2 rounded-lg border border-white/60 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              {t('hero.ctaLookbook')}
            </a>
          </div>
        </div>
      </section>

      {/* Featured drop strip — canvas light */}
      <section className="bg-canvas py-16 sm:py-20" aria-labelledby="home-products">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                {t('home.dropEyebrow')}
              </p>
              <h2 id="home-products" className="mt-2 font-display text-2xl tracking-tight sm:text-3xl">
                {t('product.newArrivals')}
              </h2>
            </div>
            <a href="#/category/" className="text-sm font-semibold text-accent hover:underline">
              {t('hero.cta')} →
            </a>
          </div>
          {error ? (
            <div className="py-16 text-center">
              <p className="text-stone-500">{error}</p>
            </div>
          ) : (
            <ProductGrid products={featured.slice(0, 8)} loading={loading} />
          )}
        </div>
      </section>

      {/* Category tiles — warm stone band, hover zoom */}
      <section className="band-texture bg-stone-band py-16 sm:py-20" aria-labelledby="home-cats">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {t('home.catsEyebrow')}
          </p>
          <h2 id="home-cats" className="mt-2 font-display text-2xl tracking-tight sm:text-3xl">
            {t('nav.categories')}
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4" role="list">
            {categories.slice(0, 4).map((c, i) => (
              <li key={c.id}>
                <a
                  href={`#/category/${c.slug}`}
                  className="group relative block overflow-hidden rounded-2xl shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="aspect-[4/5] overflow-hidden bg-stone-100">
                    <img
                      src={CAT_IMG[i % CAT_IMG.length]}
                      alt={c.name}
                      loading="lazy"
                      onError={hideBroken}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 pt-10">
                    <span className="font-display text-lg text-white">{c.name}</span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Editorial lookbook / story split band — 50/50 image + copy + CTA to /about */}
      <section className="bg-surface py-16 sm:py-20" aria-labelledby="home-editorial">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
          <div className="overflow-hidden rounded-2xl">
            <SmartImage src={LOOKBOOK_1} alt={t('home.lookbook1Alt')} ratio="aspect-[4/5]" className="rounded-2xl" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              {t('home.editorialEyebrow')}
            </p>
            <h2 id="home-editorial" className="mt-2 font-display text-2xl tracking-tight sm:text-4xl">
              {t('home.editorialTitle')}
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-stone-600">{t('home.editorialText')}</p>
            <a
              href="#/about"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent"
            >
              {t('home.editorialCta')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>
      </section>

      {/* Dark charcoal brand values + newsletter band */}
      <section className="bg-charcoal py-16 text-white sm:py-20" aria-labelledby="home-newsletter">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-soft">
                {t('home.valuesEyebrow')}
              </p>
              <h2 className="mt-2 font-display text-2xl tracking-tight sm:text-3xl">{t('home.valuesTitle')}</h2>
              <ul className="mt-6 space-y-4" role="list">
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
                  <p className="text-sm leading-relaxed text-stone-300">{t('home.value1')}</p>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
                  <p className="text-sm leading-relaxed text-stone-300">{t('home.value2')}</p>
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
                  <p className="text-sm leading-relaxed text-stone-300">{t('home.value3')}</p>
                </li>
              </ul>
            </div>
            <div className="lg:pl-8">
              <h2 id="home-newsletter" className="font-display text-2xl tracking-tight sm:text-3xl">
                {t('newsletter.title')}
              </h2>
              <p className="mt-3 text-stone-300">{t('newsletter.text')}</p>
              {newsletterState === 'done' ? (
                <p className="mt-6 rounded-lg bg-white/10 px-4 py-3 text-sm font-semibold text-white" role="status">
                  {t('newsletter.success')}
                </p>
              ) : (
                <form onSubmit={submitNewsletter} className="mt-6 flex flex-col gap-2 sm:flex-row" noValidate>
                  <label htmlFor="newsletter-email" className="sr-only">
                    {t('newsletter.emailLabel')}
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setNewsletterState('idle');
                    }}
                    placeholder={t('newsletter.emailPlaceholder')}
                    className="flex-1 rounded-lg border border-stone-600 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-stone-400 focus:border-accent"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/80"
                  >
                    {t('newsletter.cta')}
                  </button>
                </form>
              )}
              {newsletterState === 'error' && (
                <p className="mt-3 text-sm font-medium text-accent-soft" role="alert">
                  {t('newsletter.invalidEmail')}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}