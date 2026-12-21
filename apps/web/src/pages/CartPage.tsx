import { useState } from 'react';
import { Minus, Plus, Trash2, ShoppingBag, Tag, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { useCart } from '../context/cart';
import * as api from '../services/api';
import { formatMoney, clampQty } from '../utils/format';
import { navigate } from '../router';

export function CartPage() {
  const { t, lang } = useI18n();
  const { cart, setQty, remove, refresh } = useCart();
  const [promoInput, setPromoInput] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  const locale = lang === 'mk' ? 'mk-MK' : 'en-GB';

  const applyPromo = async () => {
    const code = promoInput.trim();
    if (!code) return;
    setPromoBusy(true);
    setPromoError(null);
    try {
      await api.applyPromo(code);
      await refresh();
      setPromoInput('');
    } catch {
      setPromoError(t('cart.promoInvalid'));
    } finally {
      setPromoBusy(false);
    }
  };

  const removePromo = async () => {
    setPromoBusy(true);
    try {
      await api.clearPromo();
      await refresh();
    } finally {
      setPromoBusy(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6">
        <ShoppingBag className="mx-auto h-16 w-16 text-stone-300" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold">{t('cart.title')}</h1>
        <p className="mt-2 text-stone-500">{t('cart.empty')}</p>
        <button
          type="button"
          onClick={() => navigate('category/')}
          className="mt-6 rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-accent"
        >
          {t('cart.emptyCta')}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">
        {t('cart.title')}
        <span className="ml-2 text-lg font-normal text-stone-500">({cart.item_count})</span>
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Items */}
        <ul className="divide-y divide-stone-200 lg:col-span-2" role="list">
          {cart.items.map((item) => (
            <li key={item.variant_id} className="flex gap-4 py-6">
              <div className="flex-1">
                <a href={`#/product/${item.slug}`} className="font-semibold hover:text-accent">
                  {item.product_name}
                </a>
                <p className="text-sm text-stone-500">
                  {item.variant_name} · {item.sku}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    className="rounded border border-stone-300 p-1.5 hover:bg-stone-100 disabled:opacity-40"
                    aria-label={`${t('product.qty')} −1`}
                    disabled={item.qty <= 1}
                    onClick={() => void setQty(item.variant_id, item.qty - 1)}
                  >
                    <Minus className="h-4 w-4" aria-hidden />
                  </button>
                  <span className="w-10 text-center text-sm font-medium">{item.qty}</span>
                  <button
                    type="button"
                    className="rounded border border-stone-300 p-1.5 hover:bg-stone-100 disabled:opacity-40"
                    aria-label={`${t('product.qty')} +1`}
                    disabled={item.qty >= item.stock}
                    onClick={() => void setQty(item.variant_id, clampQty(item.qty + 1, item.stock))}
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                {item.qty >= item.stock && (
                  <p className="mt-2 text-xs text-amber-600">{t('product.maxStock')}</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-3">
                <span className="font-bold">{formatMoney(item.line_total_minor, 'EUR', locale)}</span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-sm text-stone-400 hover:text-red-600"
                  aria-label={`${t('cart.remove')} ${item.product_name}`}
                  onClick={() => void remove(item.variant_id)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  {t('cart.remove')}
                </button>
              </div>
            </li>
          ))}
        </ul>

        {/* Summary */}
        <aside className="h-fit rounded-xl border border-stone-200 bg-white p-6">
          <h2 className="text-lg font-bold">{t('checkout.orderSummary')}</h2>

          {/* Promo code */}
          <div className="mt-4">
            {cart.promo ? (
              <div className="flex items-center justify-between rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-4 w-4" aria-hidden />
                  {cart.promo.code}
                </span>
                <button
                  type="button"
                  onClick={removePromo}
                  disabled={promoBusy}
                  aria-label={t('cart.removePromo')}
                  className="rounded p-1 hover:bg-green-100"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <label htmlFor="promo" className="sr-only">
                  {t('cart.promoCode')}
                </label>
                <input
                  id="promo"
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value);
                    setPromoError(null);
                  }}
                  placeholder={t('cart.promoCode')}
                  className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-accent"
                />
                <button
                  type="button"
                  disabled={promoBusy || !promoInput.trim()}
                  onClick={applyPromo}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-100 disabled:opacity-40"
                >
                  {t('cart.applyPromo')}
                </button>
              </div>
            )}
            {promoError && <p className="mt-1 text-xs text-red-600">{promoError}</p>}
          </div>

          {/* Totals */}
          <dl className="mt-6 space-y-2 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt>{t('cart.subtotal')}</dt>
              <dd>{formatMoney(cart.subtotal_minor, 'EUR', locale)}</dd>
            </div>
            {cart.promo && (
              <div className="flex justify-between text-green-700">
                <dt>{t('cart.discount')}</dt>
                <dd>−{formatMoney(cart.promo.discount_minor, 'EUR', locale)}</dd>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <dt>{t('cart.shipping')}</dt>
              <dd className="text-stone-500">{t('cart.shippingCalculated')}</dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold">
              <dt>{t('cart.total')}</dt>
              <dd>{formatMoney(cart.total_minor, 'EUR', locale)}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => navigate('checkout')}
            className="mt-6 w-full rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent"
          >
            {t('cart.checkout')}
          </button>
          <button
            type="button"
            onClick={() => navigate('category/')}
            className="mt-2 w-full rounded-lg border border-stone-300 px-6 py-2.5 text-sm font-medium hover:bg-stone-100"
          >
            {t('cart.emptyCta')}
          </button>
        </aside>
      </div>
    </div>
  );
}