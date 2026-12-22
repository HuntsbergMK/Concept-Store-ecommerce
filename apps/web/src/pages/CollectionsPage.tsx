import { ArrowRight } from 'lucide-react';
import { useI18n } from '../i18n';

/**
 * Curated seasonal drops. Item counts are editorial copy for the collection
 * concept (the catalog API filters by numeric category id), so each card
 * links into the full catalog rather than a fixed query.
 */
interface Collection {
  id: string;
  title: { en: string; mk: string };
  desc: { en: string; mk: string };
  count: number;
  image: string;
}

const COLLECTIONS: Collection[] = [
  {
    id: 'autumn-objects',
    title: { en: 'Autumn Objects', mk: 'Есенски предмети' },
    desc: {
      en: 'Warm textures and earthy tones for the season — throws, stoneware and slow-made accents.',
      mk: 'Топли текстури и земјени тонови за сезоната — вунени покривки, камена глинена посуда и бавно изработени детали.',
    },
    count: 24,
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=1200&q=80&auto=format&fit=crop',
  },
  {
    id: 'minimal-ceramics',
    title: { en: 'Minimal Ceramics', mk: 'Минималска керамика' },
    desc: {
      en: 'Hand-thrown vessels and tableware in quiet glazes. Small batches, no two alike.',
      mk: 'Рачно обликувани садови и послужавници во тивки глеци. Мали серии — нема две исти.',
    },
    count: 18,
    image: 'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?w=1200&q=80&auto=format&fit=crop',
  },
  {
    id: 'studio-lighting',
    title: { en: 'Studio Lighting', mk: 'Студиска расвета' },
    desc: {
      en: 'Sculptural lamps that wash a room in soft, warm light — made for evenings in.',
      mk: 'Скулптурални лампи кои ја исполнуваат просторијата со мека, топла светлина — за вечерите дома.',
    },
    count: 12,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=1200&q=80&auto=format&fit=crop',
  },
  {
    id: 'everyday-carry',
    title: { en: 'Everyday Carry', mk: 'Секојдневни предмети' },
    desc: {
      en: 'Durable bags, wallets and tools that get better with age. Built for daily use.',
      mk: 'Издржливи чанти, паричници и алати што стануваат подобри со годините. Направени за секојдневна употреба.',
    },
    count: 31,
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=1200&q=80&auto=format&fit=crop',
  },
];

export function CollectionsPage() {
  const { t, lang } = useI18n();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('collections.eyebrow')}</p>
        <h1 className="mt-2 font-display text-4xl font-bold">{t('collections.title')}</h1>
        <p className="mt-3 text-stone-500">{t('collections.subtitle')}</p>
      </header>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        {COLLECTIONS.map((c) => (
          <article key={c.id} className="group overflow-hidden rounded-xl border border-stone-200 bg-white">
            <a href="#/category/" className="block aspect-[4/3] overflow-hidden bg-stone-100" aria-label={c.title[lang]}>
              <img
                src={c.image}
                alt={c.title[lang]}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </a>
            <div className="p-6">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-bold">{c.title[lang]}</h2>
                <span className="shrink-0 text-sm font-semibold text-accent">
                  {t('collections.itemCount', { count: c.count })}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-stone-500">{c.desc[lang]}</p>
              <a
                href="#/category/"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline"
              >
                {t('collections.browse')}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}