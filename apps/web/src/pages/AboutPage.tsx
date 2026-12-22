import { Compass, Gem, Heart, Leaf, ImageIcon } from 'lucide-react';
import { useI18n } from '../i18n';

const IMG = 'https://images.unsplash.com';
const HERO_IMG = `${IMG}/photo-1497366216548-37526070297c?w=1400&q=80&auto=format&fit=crop`;
const STUDIO_1 = `${IMG}/photo-1524758631624-e2822e304c36?w=800&q=80&auto=format&fit=crop`;
const STUDIO_2 = `${IMG}/photo-1497366216548-37526070297c?w=800&q=80&auto=format&fit=crop`;
const STUDIO_3 = `${IMG}/photo-1445205170230-053b83016050?w=800&q=80&auto=format&fit=crop`;

const TIMELINE = [
  { year: '2019', key: 'about.tl1' },
  { year: '2021', key: 'about.tl2' },
  { year: '2023', key: 'about.tl3' },
  { year: '2025', key: 'about.tl4' },
];

const VALUES = [
  { icon: Leaf, key: 'about.value1' },
  { icon: Gem, key: 'about.value2' },
  { icon: Heart, key: 'about.value3' },
];

function hideBroken(e: React.SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  img.dataset.failed = 'true';
  img.style.display = 'none';
  const fallback = img.parentElement?.querySelector('[data-img-fallback]');
  if (fallback instanceof HTMLElement) fallback.style.display = 'flex';
}

function Img({ src, alt, ratio }: { src: string; alt: string; ratio: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-stone-100 ${ratio}`}>
      <img src={src} alt={alt} loading="lazy" onError={hideBroken} className="h-full w-full object-cover" />
      <div data-img-fallback className="absolute inset-0 hidden items-center justify-center text-stone-300" aria-hidden>
        <ImageIcon className="h-10 w-10" />
      </div>
    </div>
  );
}

export function AboutPage() {
  const { t } = useI18n();

  return (
    <div className="bg-canvas">
      {/* Hero banner */}
      <section className="relative overflow-hidden bg-charcoal text-white">
        <img
          src={HERO_IMG}
          alt=""
          aria-hidden
          onError={hideBroken}
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6 sm:pb-20 sm:pt-36">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-soft">{t('about.eyebrow')}</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            {t('about.title')}
          </h1>
          <p className="mt-4 max-w-xl text-stone-200">{t('about.subtitle')}</p>
        </div>
      </section>

      {/* Brand story — 2 column */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('about.storyEyebrow')}</p>
            <h2 className="mt-2 font-display text-2xl tracking-tight sm:text-3xl">{t('about.storyTitle')}</h2>
          </div>
          <div className="space-y-4 text-stone-600">
            <p>{t('about.storyP1')}</p>
            <p>{t('about.storyP2')}</p>
          </div>
        </div>
      </section>

      {/* Curation philosophy */}
      <section className="band-texture bg-stone-band py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <Compass className="mx-auto h-8 w-8 text-accent" aria-hidden />
          <h2 className="mt-4 font-display text-2xl tracking-tight sm:text-3xl">{t('about.philosophyTitle')}</h2>
          <p className="mt-4 text-stone-600">{t('about.philosophyText')}</p>
        </div>
      </section>

      {/* Editorial image grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="about-grid">
        <h2 id="about-grid" className="sr-only">{t('about.gridTitle')}</h2>
        <div className="grid gap-6 sm:grid-cols-3">
          <Img src={STUDIO_1} alt={t('about.grid1Alt')} ratio="aspect-square" />
          <Img src={STUDIO_2} alt={t('about.grid2Alt')} ratio="aspect-square" />
          <Img src={STUDIO_3} alt={t('about.grid3Alt')} ratio="aspect-square" />
        </div>
      </section>

      {/* Values strip */}
      <section className="band-texture bg-stone-band py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-3">
          {VALUES.map((v, i) => {
            const Icon = v.icon;
            return (
              <div key={v.key} className="rounded-2xl bg-white p-6 shadow-sm">
                <Icon className="h-6 w-6 text-accent" aria-hidden />
                <h3 className="mt-3 font-display text-lg">{t(`${v.key}.title`)}</h3>
                <p className="mt-2 text-sm text-stone-600">{t(`${v.key}.text`)}</p>
                <span className="sr-only">{i + 1}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Timeline strip */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="about-timeline">
        <h2 id="about-timeline" className="font-display text-2xl tracking-tight sm:text-3xl">
          {t('about.timelineTitle')}
        </h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TIMELINE.map((m) => (
            <li key={m.year} className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="font-display text-2xl text-accent">{m.year}</p>
              <p className="mt-2 text-sm text-stone-600">{t(m.key)}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}