import { useI18n } from '../i18n';

const SECTIONS = [
  { id: 'privacy-collect', key: 'privacy.collect' },
  { id: 'privacy-use', key: 'privacy.use' },
  { id: 'privacy-cookies', key: 'privacy.cookies' },
  { id: 'privacy-processors', key: 'privacy.processors' },
  { id: 'privacy-retention', key: 'privacy.retention' },
  { id: 'privacy-rights', key: 'privacy.rights' },
  { id: 'privacy-contact', key: 'privacy.contact' },
] as const;

export function PrivacyPage() {
  const { t } = useI18n();

  return (
    <div className="bg-canvas">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('privacy.eyebrow')}</p>
          <h1 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">{t('privacy.title')}</h1>
          <p className="mt-2 text-sm text-stone-500">{t('privacy.updated', { date: '2026-12-01' })}</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[220px_1fr] lg:gap-16">
        <nav aria-label={t('privacy.tocTitle')} className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">{t('privacy.tocTitle')}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="hover:text-accent">
                  {t(s.key)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="max-w-prose space-y-12 text-stone-600">
          <section id="privacy-collect" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('privacy.collect')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('privacy.collectP1')}</p>
              <p>{t('privacy.collectP2')}</p>
            </div>
          </section>
          <section id="privacy-use" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('privacy.use')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('privacy.useP1')}</p>
              <p>{t('privacy.useP2')}</p>
            </div>
          </section>
          <section id="privacy-cookies" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('privacy.cookies')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('privacy.cookiesP1')}</p>
              <p>{t('privacy.cookiesP2')}</p>
            </div>
          </section>
          <section id="privacy-processors" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('privacy.processors')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('privacy.processorsP1')}</p>
              <p>{t('privacy.processorsP2')}</p>
            </div>
          </section>
          <section id="privacy-retention" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('privacy.retention')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('privacy.retentionP1')}</p>
              <p>{t('privacy.retentionP2')}</p>
            </div>
          </section>
          <section id="privacy-rights" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('privacy.rights')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('privacy.rightsP1')}</p>
              <p>{t('privacy.rightsP2')}</p>
            </div>
          </section>
          <section id="privacy-contact" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('privacy.contact')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('privacy.contactP1')}</p>
              <p>
                <a href="mailto:hello@conceptstore.mk" className="font-semibold text-accent hover:underline">
                  hello@conceptstore.mk
                </a>
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}