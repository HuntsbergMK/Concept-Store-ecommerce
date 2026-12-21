import { useEffect, useState } from 'react';
import { CheckCircle2, Package, Clock } from 'lucide-react';
import { useI18n } from '../i18n';
import * as api from '../services/api';
import { formatMoneyMain, formatDate } from '../utils/format';
import { navigate } from '../router';
import type { Order } from '../types';

interface OrderConfirmPageProps {
  orderId?: string;
}

export function OrderConfirmPage({ orderId }: OrderConfirmPageProps) {
  const { t, lang } = useI18n();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    api
      .getOrder(orderId)
      .then((o) => {
        if (!cancelled) setOrder(o);
      })
      .catch(() => {
        if (!cancelled) setError('not_found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6" role="status" aria-label={t('common.loading')}>
        <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-stone-200 border-t-accent" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <p className="text-lg font-semibold">{t('common.error')}</p>
        <button
          type="button"
          onClick={() => navigate('')}
          className="mt-4 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent"
        >
          {t('common.back')}
        </button>
      </div>
    );
  }

  const locale = lang === 'mk' ? 'mk-MK' : 'en-GB';

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      {/* Success header */}
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-green-600" aria-hidden />
        <h1 className="mt-4 text-3xl font-bold">{t('order.confirmed')}</h1>
        <p className="mt-2 text-stone-500">{t('order.thanks')}</p>
        <p className="mt-4 inline-block rounded-lg bg-stone-100 px-4 py-2 font-mono text-sm font-semibold">
          {t('order.number')}: {order.id}
        </p>
      </div>

      {/* Order details */}
      <div className="mt-10 rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-4 border-b border-stone-200 pb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {t(`order.status.${order.order_status}`)}
          </span>
          {order.payment_method === 'cod' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium">
              <Package className="h-3.5 w-3.5" aria-hidden />
              {t('checkout.paymentCod')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium">
              <Package className="h-3.5 w-3.5" aria-hidden />
              {t('checkout.paymentSandbox')}
            </span>
          )}
          <span className="ml-auto text-sm text-stone-500">
            {formatDate(order.created_at, locale)}
          </span>
        </div>

        {/* Items */}
        <ul className="divide-y divide-stone-100 py-2" role="list">
          {order.items?.map((item) => (
            <li key={item.id} className="flex items-center justify-between py-3 text-sm">
              <span>
                {item.product_name}
                {item.variant_name ? ` · ${item.variant_name}` : ''} × {item.qty}
              </span>
              <span className="font-medium">{formatMoneyMain(item.line_total, 'EUR', locale)}</span>
            </li>
          ))}
        </ul>

        {/* Totals */}
        <dl className="space-y-2 border-t border-stone-200 pt-4 text-sm">
          <div className="flex justify-between">
            <dt>{t('cart.subtotal')}</dt>
            <dd>{formatMoneyMain(order.subtotal, 'EUR', locale)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('cart.shipping')}</dt>
            <dd>{formatMoneyMain(order.shipping, 'EUR', locale)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-green-700">
              <dt>{t('cart.discount')}</dt>
              <dd>−{formatMoneyMain(order.discount, 'EUR', locale)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold">
            <dt>{t('cart.total')}</dt>
            <dd>{formatMoneyMain(order.total, 'EUR', locale)}</dd>
          </div>
        </dl>

        {/* Shipping address */}
        <div className="mt-6 rounded-lg bg-stone-50 p-4 text-sm">
          <p className="font-semibold">{order.customer_name}</p>
          <p className="text-stone-600">
            {order.address_line1}
            {order.address_line2 ? `, ${order.address_line2}` : ''}
          </p>
          <p className="text-stone-600">
            {order.postal_code} {order.city}, {order.country}
          </p>
          <p className="mt-1 text-stone-500">{order.customer_email}</p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={() => navigate('category/')}
          className="rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent"
        >
          {t('cart.emptyCta')}
        </button>
        <button
          type="button"
          onClick={() => navigate('')}
          className="rounded-lg border border-stone-300 px-6 py-3 text-sm font-medium hover:bg-stone-100"
        >
          {t('common.back')}
        </button>
      </div>
    </div>
  );
}