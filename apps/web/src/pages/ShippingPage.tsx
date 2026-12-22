import { useState } from 'react';
import { ChevronDown, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useI18n } from '../i18n';

const FAQ_ITEMS = [
  { q: 'shipping.faq1q', a: 'shipping.faq1a' },
  { q: 'shipping.faq2q', a: 'shipping.faq2a' },
  { q: 'shipping.faq3q', a: 'shipping.faq3a' },
  { q: 'shipping.faq4q', a: 'shipping.faq4a' },
  { q: 'shipping.faq5q', a: 'shipping.faq5a' },
];

const RETURNS = [
  { icon: RotateCcw, key: 'shipping.return1' },
  { icon: ShieldCheck, key: 'shipping.return2' },
  { icon: Truck, key: 'shipping.return3' },
];

export function ShippingPage() {
  const { t } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const zones = [
    { zone: t('shipping.zoneDomestic'), time: t('shipping.days13'), cost: t('shipping.costDomestic') },
    { zone: t('shipping.zoneRegional'), time: t('shipping.days37'), cost: t('shipping.costRegional') },
    { zone: t('shipping.zoneInternational'), time: t('shipping.days714'), cost: t('shipping.costInternational') },
  ];

  return (
    <div className="bg-canvas">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{t('shipping.eyebrow')}</p>
          <h1 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">{t('shipping.title')}</h1>
          <p className="mt-3 max-w-2xl text-stone-600">{t('shipping.subtitle')}</p>
        </div>
      </header>

      {/* Delivery zones table */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="shipping-zones">
        <h2 id="shipping-zones" className="font-display text-2xl tracking-tight">
          {t('shipping.zonesTitle')}
        </h2>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-band text-left">
                <th className="px-4 py-3 font-semibold">{t('shipping.colZone')}</th>
                <th className="px-4 py-3 font-semibold">{t('shipping.colTime')}</th>
                <th className="px-4 py-3 font-semibold">{t('shipping.colCost')}</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.zone} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 font-medium">{z.zone}</td>
                  <td className="px-4 py-3 text-stone-600">{z.time}</td>
                  <td className="px-4 py-3 text-stone-600">{z.cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-stone-400">{t('shipping.note')}</p>
        <p className="mt-6 rounded-2xl bg-charcoal px-6 py-4 text-sm font-medium text-white" role="note">
          {t('shipping.freeThreshold')}
        </p>
      </section>

      {/* Return policy highlight cards */}
      <section className="band-texture bg-stone-band py-12 sm:py-16" aria-labelledby="shipping-returns">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-3">
          {RETURNS.map((r) => {
            const Icon = r.icon;
            return (
              <div key={r.key} className="rounded-2xl bg-white p-6 shadow-sm">
                <Icon className="h-6 w-6 text-accent" aria-hidden />
                <h3 className="mt-3 font-display text-lg">{t(`${r.key}.title`)}</h3>
                <p className="mt-2 text-sm text-stone-600">{t(`${r.key}.text`)}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ accordion */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="shipping-faq">
        <h2 id="shipping-faq" className="font-display text-2xl tracking-tight">
          {t('shipping.faqTitle')}
        </h2>
        <div className="mt-6 space-y-3">
          {FAQ_ITEMS.map((item, i) => {
            const open = openFaq === i;
            return (
              <div key={item.q} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold hover:bg-stone-50"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : i)}
                >
                  {t(item.q)}
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-stone-400 transition-transform ${open ? 'rotate-180' : ''}`}
                    aria-hidden
                  />
                </button>
                {open && (
                  <p className="border-t border-stone-100 px-5 py-4 text-sm leading-relaxed text-stone-600">
                    {t(item.a)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}