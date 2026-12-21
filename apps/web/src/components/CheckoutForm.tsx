import { useState } from 'react';
import { useI18n } from '../i18n';
import { useCart } from '../context/cart';
import { formatMoney } from '../utils/format';
import { navigate } from '../router';
import { ApiRequestError } from '../services/api';

interface CheckoutFormProps {
  onPlaced: (orderId: string) => void;
}

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  postalCode: string;
  country: string;
  countryCode: string;
  notes: string;
  paymentMethod: 'cod' | 'sandbox';
}

const initialForm: FormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address1: '',
  address2: '',
  city: '',
  postalCode: '',
  country: 'Северна Македонија',
  countryCode: 'MK',
  notes: '',
  paymentMethod: 'cod',
};

export function CheckoutForm({ onPlaced }: CheckoutFormProps) {
  const { t, lang } = useI18n();
  const { cart, refresh } = useCart();
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const locale = lang === 'mk' ? 'mk-MK' : 'en-GB';
  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.firstName.trim()) next.firstName = t('checkout.required');
    if (!form.lastName.trim()) next.lastName = t('checkout.required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = t('checkout.invalidEmail');
    if (!form.phone.trim()) next.phone = t('checkout.required');
    if (!form.address1.trim()) next.address1 = t('checkout.required');
    if (!form.city.trim()) next.city = t('checkout.required');
    if (!form.postalCode.trim()) next.postalCode = t('checkout.required');
    if (!form.country.trim()) next.country = t('checkout.required');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { placeOrder } = await import('../services/api');
      const res = await placeOrder({
        customer_name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
        customer_email: form.email.trim(),
        customer_phone: form.phone.trim(),
        address_line1: form.address1.trim(),
        address_line2: form.address2.trim() || undefined,
        city: form.city.trim(),
        postal_code: form.postalCode.trim(),
        country: form.country.trim(),
        country_code: form.countryCode,
        notes: form.notes.trim() || undefined,
        payment_method: form.paymentMethod,
        promo_code: cart.promo?.code,
      });
      await refresh();
      onPlaced(String(res.order.id));
    } catch (err) {
      const msg =
        err instanceof ApiRequestError && err.code === 'insufficient_stock'
          ? 'Недостатна залиха за една од stavките.'
          : t('checkout.submitError');
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (key: keyof FormState) =>
    `w-full rounded-lg border px-4 py-2.5 text-sm focus:border-accent ${
      errors[key] ? 'border-red-500' : 'border-stone-300'
    }`;

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      <section aria-labelledby="checkout-contact">
        <h2 id="checkout-contact" className="mb-4 text-lg font-bold">
          {t('checkout.contact')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="co-first" className="mb-1 block text-sm font-medium">
              {t('checkout.firstName')} *
            </label>
            <input id="co-first" type="text" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} className={inputClass('firstName')} aria-invalid={!!errors.firstName} />
            {errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName}</p>}
          </div>
          <div>
            <label htmlFor="co-last" className="mb-1 block text-sm font-medium">
              {t('checkout.lastName')} *
            </label>
            <input id="co-last" type="text" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} className={inputClass('lastName')} aria-invalid={!!errors.lastName} />
            {errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName}</p>}
          </div>
          <div>
            <label htmlFor="co-email" className="mb-1 block text-sm font-medium">
              {t('checkout.email')} *
            </label>
            <input id="co-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} className={inputClass('email')} aria-invalid={!!errors.email} />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor="co-phone" className="mb-1 block text-sm font-medium">
              {t('checkout.phone')} *
            </label>
            <input id="co-phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} className={inputClass('phone')} aria-invalid={!!errors.phone} />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
          </div>
        </div>
      </section>

      <section aria-labelledby="checkout-shipping">
        <h2 id="checkout-shipping" className="mb-4 text-lg font-bold">
          {t('checkout.shipping')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="co-addr1" className="mb-1 block text-sm font-medium">
              {t('checkout.address')} *
            </label>
            <input id="co-addr1" type="text" autoComplete="address-line1" value={form.address1} onChange={set('address1')} className={inputClass('address1')} aria-invalid={!!errors.address1} />
            {errors.address1 && <p className="mt-1 text-xs text-red-600">{errors.address1}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="co-addr2" className="mb-1 block text-sm font-medium">
              {t('checkout.address2')}
            </label>
            <input id="co-addr2" type="text" autoComplete="address-line2" value={form.address2} onChange={set('address2')} className={inputClass('address2')} />
          </div>
          <div>
            <label htmlFor="co-city" className="mb-1 block text-sm font-medium">
              {t('checkout.city')} *
            </label>
            <input id="co-city" type="text" autoComplete="address-level2" value={form.city} onChange={set('city')} className={inputClass('city')} aria-invalid={!!errors.city} />
            {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
          </div>
          <div>
            <label htmlFor="co-postal" className="mb-1 block text-sm font-medium">
              {t('checkout.postalCode')} *
            </label>
            <input id="co-postal" type="text" autoComplete="postal-code" value={form.postalCode} onChange={set('postalCode')} className={inputClass('postalCode')} aria-invalid={!!errors.postalCode} />
            {errors.postalCode && <p className="mt-1 text-xs text-red-600">{errors.postalCode}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="co-country" className="mb-1 block text-sm font-medium">
              {t('checkout.country')} *
            </label>
            <select
              id="co-country"
              value={form.countryCode}
              onChange={(e) => {
                const code = e.target.value;
                const names: Record<string, string> = {
                  MK: 'Северна Македонија',
                  RS: 'Србија',
                  AL: 'Албанија',
                  XK: 'Косово',
                  ME: 'Црна Гора',
                  BG: 'Бугарија',
                  GR: 'Грција',
                  OTHER: 'Друга држава',
                };
                setForm((f) => ({
                  ...f,
                  countryCode: code,
                  country: code === 'OTHER' ? f.country : names[code] ?? f.country,
                }));
              }}
              className="w-full rounded-lg border border-stone-300 px-4 py-2.5 text-sm focus:border-accent"
            >
              <option value="MK">Северна Македонија (MK)</option>
              <option value="RS">Србија (RS)</option>
              <option value="AL">Албанија (AL)</option>
              <option value="XK">Косово (XK)</option>
              <option value="ME">Црна Гора (ME)</option>
              <option value="BG">Бугарија (BG)</option>
              <option value="GR">Грција (GR)</option>
              <option value="OTHER">Друга (Other)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="co-notes" className="mb-1 block text-sm font-medium">
              {t('checkout.notes')}
            </label>
            <textarea id="co-notes" rows={2} value={form.notes} onChange={set('notes')} className={inputClass('notes')} />
          </div>
        </div>
      </section>

      <section aria-labelledby="checkout-payment">
        <h2 id="checkout-payment" className="mb-4 text-lg font-bold">
          {t('checkout.payment')}
        </h2>
        <div className="space-y-3">
          <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${form.paymentMethod === 'cod' ? 'border-accent bg-orange-50' : 'border-stone-300'}`}>
            <input
              type="radio"
              name="payment"
              value="cod"
              checked={form.paymentMethod === 'cod'}
              onChange={set('paymentMethod')}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-semibold">{t('checkout.paymentCod')}</span>
              <span className="block text-xs text-stone-500">{t('checkout.paymentCodDesc')}</span>
            </span>
          </label>
          <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${form.paymentMethod === 'sandbox' ? 'border-accent bg-orange-50' : 'border-stone-300'}`}>
            <input
              type="radio"
              name="payment"
              value="sandbox"
              checked={form.paymentMethod === 'sandbox'}
              onChange={set('paymentMethod')}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-semibold">{t('checkout.paymentSandbox')}</span>
              <span className="block text-xs text-stone-500">{t('checkout.paymentSandboxDesc')}</span>
            </span>
          </label>
        </div>
      </section>

      <section aria-labelledby="checkout-summary" className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 id="checkout-summary" className="mb-4 text-lg font-bold">
          {t('checkout.orderSummary')}
        </h2>
        <ul className="space-y-2 text-sm" role="list">
          {cart.items.map((item) => (
            <li key={item.variant_id} className="flex justify-between">
              <span>
                {item.product_name} × {item.qty}
              </span>
              <span className="font-medium">{formatMoney(item.line_total_minor, 'EUR', locale)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-stone-200 pt-4 text-sm">
          <div className="flex justify-between">
            <span>{t('cart.subtotal')}</span>
            <span>{formatMoney(cart.subtotal_minor, 'EUR', locale)}</span>
          </div>
          {cart.promo && (
            <div className="flex justify-between text-green-700">
              <span>
                {t('cart.discount')} · {cart.promo.code}
              </span>
              <span>−{formatMoney(cart.promo.discount_minor, 'EUR', locale)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold">
            <span>{t('cart.total')}</span>
            <span>{formatMoney(cart.total_minor, 'EUR', locale)}</span>
          </div>
        </div>
      </section>

      {submitError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || cart.items.length === 0}
        className="w-full rounded-lg bg-brand px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? t('common.loading') : t('checkout.placeOrder')}
      </button>

      {cart.items.length === 0 && (
        <p className="text-center text-sm text-stone-500">
          {t('cart.empty')} —{' '}
          <button type="button" className="font-semibold text-accent underline" onClick={() => navigate('category/')}>
            {t('cart.emptyCta')}
          </button>
        </p>
      )}
    </form>
  );
}