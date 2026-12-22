import { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useI18n } from '../i18n';

const IMG = 'https://images.unsplash.com';
const SHOWROOM_IMG = `${IMG}/photo-1555529669-e69e7aa0ba9a?w=2000&q=80&auto=format&fit=crop`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

function hideBroken(e: React.SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  img.dataset.failed = 'true';
  img.style.display = 'none';
  const fallback = img.parentElement?.querySelector('[data-img-fallback]');
  if (fallback instanceof HTMLElement) fallback.style.display = 'flex';
}

export function ContactPage() {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('general');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [sent, setSent] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    if (!name.trim()) next.name = t('contact.errName');
    if (!EMAIL_RE.test(email.trim())) next.email = t('contact.errEmail');
    if (!message.trim()) next.message = t('contact.errMessage');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSent(true);
    setName('');
    setEmail('');
    setSubject('general');
    setMessage('');
  };

  // Spec hours: Mon–Sat 10:00–19:00, closed Sunday.
  const hours = [
    { day: t('contact.hoursWeekdays'), value: '10:00 – 19:00' },
    { day: t('contact.hoursSat'), value: '10:00 – 19:00' },
    { day: t('contact.hoursSun'), value: t('contact.closed') },
  ];

  return (
    <div className="bg-canvas">
      {/* Showroom header */}
      <section className="relative overflow-hidden bg-charcoal text-white">
        <img
          src={SHOWROOM_IMG}
          alt=""
          aria-hidden
          onError={hideBroken}
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-28 sm:px-6 sm:pb-16 sm:pt-36">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-soft">{t('contact.eyebrow')}</p>
          <h1 className="mt-3 font-display text-4xl leading-tight tracking-tight sm:text-5xl">{t('contact.title')}</h1>
          <p className="mt-4 max-w-xl text-stone-200">{t('contact.subtitle')}</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Details + hours */}
          <div>
            <h2 className="font-display text-2xl tracking-tight">{t('contact.detailsTitle')}</h2>
            <ul className="mt-6 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                <span className="text-stone-600">
                  {t('contact.address')}
                  <br />
                  {t('contact.city')}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-accent" aria-hidden />
                <a href="tel:+38925550142" className="text-stone-600 hover:text-accent">
                  +389 2 555 0142
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0 text-accent" aria-hidden />
                <a href="mailto:hello@conceptstore.mk" className="text-stone-600 hover:text-accent">
                  hello@conceptstore.mk
                </a>
              </li>
            </ul>

            <div className="mt-10 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 font-display text-lg">
                <Clock className="h-5 w-5 text-accent" aria-hidden />
                {t('contact.hoursTitle')}
              </h3>
              <table className="mt-4 w-full text-sm">
                <tbody>
                  {hours.map((h) => (
                    <tr key={h.day} className="border-b border-stone-100 last:border-0">
                      <td className="py-2 font-medium">{h.day}</td>
                      <td className="py-2 text-right text-stone-600">{h.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Map placeholder */}
            <div className="mt-6 flex aspect-[16/9] items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-100 text-center">
              <div className="text-stone-400">
                <MapPin className="mx-auto h-8 w-8" aria-hidden />
                <p className="mt-2 text-sm">{t('contact.mapPlaceholder')}</p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div>
            <h2 className="font-display text-2xl tracking-tight">{t('contact.formTitle')}</h2>
            {sent ? (
              <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-6" role="status">
                <p className="font-semibold text-green-800">{t('contact.success')}</p>
                <p className="mt-1 text-sm text-green-700">{t('contact.successHint')}</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-4 text-sm font-semibold text-accent hover:underline"
                >
                  {t('contact.sendAnother')}
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium">
                    {t('contact.nameLabel')}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm focus:border-accent"
                    aria-invalid={!!errors.name}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-accent" role="alert">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium">
                    {t('contact.emailLabel')}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm focus:border-accent"
                    aria-invalid={!!errors.email}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs font-medium text-accent" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-sm font-medium">
                    {t('contact.subjectLabel')}
                  </label>
                  <select
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm focus:border-accent"
                  >
                    <option value="general">{t('contact.subjectGeneral')}</option>
                    <option value="order">{t('contact.subjectOrder')}</option>
                    <option value="returns">{t('contact.subjectReturns')}</option>
                    <option value="collaboration">{t('contact.subjectCollab')}</option>
                    <option value="other">{t('contact.subjectOther')}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium">
                    {t('contact.messageLabel')}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm focus:border-accent"
                    aria-invalid={!!errors.message}
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs font-medium text-accent" role="alert">
                      {errors.message}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-700"
                >
                  <Send className="h-4 w-4" aria-hidden />
                  {t('contact.submit')}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}