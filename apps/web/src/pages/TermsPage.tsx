import { useI18n } from '../i18n';

const SECTIONS = [
  { id: 'terms-orders', key: 'terms.orders' },
  { id: 'terms-pricing', key: 'terms.pricing' },
  { id: 'terms-payments', key: 'terms.payments' },
  { id: 'terms-shipping', key: 'terms.shipping' },
  { id: 'terms-returns', key: 'terms.returns' },
  { id: 'terms-ip', key: 'terms.ip' },
  { id: 'terms-liability', key: 'terms.liability' },
] as const;

export function TermsPage() {
  const { t } = useI18n();

  return (
    <div className="bg-canvas">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('terms.eyebrow')}</p>
          <h1 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">{t('terms.title')}</h1>
          <p className="mt-2 text-sm text-stone-500">{t('terms.updated', { date: '2026-12-01' })}</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[220px_1fr] lg:gap-16">
        {/* Sticky TOC */}
        <nav aria-label={t('terms.tocTitle')} className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">{t('terms.tocTitle')}</p>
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
          <section id="terms-orders" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('terms.orders')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('terms.ordersP1')}</p>
              <p>{t('terms.ordersP2')}</p>
            </div>
          </section>
          <section id="terms-pricing" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('terms.pricing')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('terms.pricingP1')}</p>
              <p>{t('terms.pricingP2')}</p>
            </div>
          </section>
          <section id="terms-shipping" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('terms.shipping')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('terms.shippingP1')}</p>
              <p>{t('terms.shippingP2')}</p>
            </div>
          </section>
          <section id="terms-returns" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('terms.returns')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('terms.returnsP1')}</p>
              <p>{t('terms.returnsP2')}</p>
            </div>
          </section>
          <section id="terms-payments" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('terms.payments')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('terms.paymentsP1')}</p>
              <p>{t('terms.paymentsP2')}</p>
            </div>
          </section>
          <section id="terms-ip" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('terms.ip')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('terms.ipP1')}</p>
              <p>{t('terms.ipP2')}</p>
            </div>
          </section>
          <section id="terms-liability" className="scroll-mt-24">
            <h2 className="font-display text-xl text-brand sm:text-2xl">{t('terms.liability')}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <p>{t('terms.liabilityP1')}</p>
              <p>{t('terms.liabilityP2')}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}