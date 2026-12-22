import { ArrowRight } from 'lucide-react';
import { useI18n } from '../i18n';

/**
 * Editorial lookbook: alternating full-width image/copy rows with a
 * "Shop the Look" CTA into the catalog. Images are Unsplash placeholders
 * with object-cover inside fixed aspect containers, so nothing breaks.
 */
interface Look {
  id: string;
  title: { en: string; mk: string };
  caption: { en: string; mk: string };
  image: string;
}

const LOOKS: Look[] = [
  {
    id: 'quiet-morning',
    title: { en: 'Quiet Morning', mk: 'Тивко утро' },
    caption: {
      en: 'Stoneware cups, linen throw, morning light — the kitchen as a sanctuary.',
      mk: 'Глинена шолја, ленена прекривка, утринска светлина — кујната како светилиште.',
    },
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1600&q=80&auto=format&fit=crop',
  },
  {
    id: 'warm-corner',
    title: { en: 'Warm Corner', mk: 'Топол агол' },
    caption: {
      en: 'A reading chair, a sculptural lamp, and nothing else that competes for attention.',
      mk: 'Фотелја за читање, скулптурална лампа — и ништо друго да не го краде вниманието.',
    },
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1600&q=80&auto=format&fit=crop',
  },
  {
    id: 'craft-table',
    title: { en: 'Craft Table', mk: 'Трпеза за блиски' },
    caption: {
      en: 'Handmade plates and bowls set for a long dinner with close friends.',
      mk: 'Рачно изработени чинии и садови поставени за долга вечера со блиски пријатели.',
    },
    image: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?w=1600&q=80&auto=format&fit=crop',
  },
  {
    id: 'everyday-shelf',
    title: { en: 'Everyday Shelf', mk: 'Секојдневна полица' },
    caption: {
      en: 'Objects earned, not accumulated — a shelf that tells a story over years.',
      mk: 'Предмети собрани, а не натрупани — полица што раскажува приказна низ годините.',
    },
    image: 'https://images.unsplash.com/photo-1771002469961-5447007e2896?w=1600&q=80&auto=format&fit=crop',
  },
];

export function LookbookPage() {
  const { t, lang } = useI18n();

  return (
    <div>
      <header className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('lookbook.eyebrow')}</p>
        <h1 className="mt-2 font-display text-4xl font-bold">{t('lookbook.title')}</h1>
        <p className="mt-3 max-w-2xl text-stone-500">{t('lookbook.subtitle')}</p>
      </header>

      <div className="space-y-0">
        {LOOKS.map((look, i) => {
          const flipped = i % 2 === 1;
          return (
            <section
              key={look.id}
              className="grid items-center gap-0 lg:grid-cols-2"
              aria-labelledby={`look-${look.id}`}
            >
              <div className={`aspect-[4/3] overflow-hidden bg-stone-100 ${flipped ? 'lg:order-2' : ''}`}>
                <img
                  src={look.image}
                  alt={look.title[lang]}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div
                className={`flex flex-col justify-center gap-3 px-6 py-12 lg:px-16 ${flipped ? 'lg:order-1' : ''} ${
                  i % 2 === 0 ? 'bg-surface' : 'bg-stone-band band-texture'
                }`}
              >
                <h2 id={`look-${look.id}`} className="font-display text-2xl font-bold lg:text-3xl">
                  {look.title[lang]}
                </h2>
                <p className="max-w-md leading-relaxed text-stone-500">{look.caption[lang]}</p>
                <a
                  href="#/category/"
                  className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent"
                >
                  {t('lookbook.shopLook')}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}