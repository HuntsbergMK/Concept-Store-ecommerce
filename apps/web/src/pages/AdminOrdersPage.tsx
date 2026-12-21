// Admin: order status queue — list, filter by status, update status (PATCH), view detail.
// API: GET /api/admin/orders, GET /api/admin/orders/{id}, PATCH /api/admin/orders/{id}
import { useCallback, useEffect, useState } from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import * as api from '../services/api';
import type { AdminOrderStatus, Order } from '../services/api';
import { ApiRequestError } from '../services/api';
import { formatMoney, formatDate } from '../utils/format';
import { useI18n } from '../i18n';

const STATUS_ORDER: AdminOrderStatus[] = [
  'new',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
  'payment_failed',
];

const statusColor: Record<AdminOrderStatus, string> = {
  new: 'bg-blue-100 text-blue-700',
  processing: 'bg-amber-100 text-amber-700',
  shipped: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-stone-200 text-stone-600',
  refunded: 'bg-stone-200 text-stone-600',
  payment_failed: 'bg-red-100 text-red-700',
};

export function AdminOrdersPage() {
  const { t } = useI18n();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<AdminOrderStatus | ''>('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminListOrders(filter ? { status: filter, limit: 100 } : { limit: 100 });
      setOrders(res.orders ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    } finally {
      setLoading(false);
    }
  }, [filter, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeStatus = async (order: Order, status: AdminOrderStatus) => {
    setBusyId(order.id);
    try {
      await api.adminUpdateOrderStatus(order.id, status);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, order_status: status } : o)));
      if (selected?.id === order.id) setSelected({ ...order, order_status: status });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setBusyId(null);
    }
  };

  const view = async (order: Order) => {
    try {
      const full = await api.adminGetOrder(order.id);
      setSelected(full);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-stone-900">{t('admin.ordersTitle')}</h1>
        <div className="flex gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as AdminOrderStatus | '')}
            className="rounded border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-500"
          >
            <option value="">{t('admin.allStatuses')}</option>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {t(`order.status.${s}`)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="flex items-center gap-1 rounded border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw size={14} aria-hidden="true" />
            {t('common.refresh')}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-stone-500">{t('common.loading')}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">{t('admin.colOrderRef')}</th>
                <th className="px-4 py-3">{t('admin.colCustomer')}</th>
                <th className="px-4 py-3">{t('admin.colTotal')}</th>
                <th className="px-4 py-3">{t('admin.colPayment')}</th>
                <th className="px-4 py-3">{t('admin.colStatus')}</th>
                <th className="px-4 py-3">{t('admin.colDate')}</th>
                <th className="px-4 py-3 text-right">{t('admin.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 font-mono text-xs font-medium text-stone-900">{o.order_ref}</td>
                  <td className="px-4 py-3">
                    <div className="text-stone-900">{o.customer_name}</div>
                    <div className="text-xs text-stone-400">{o.customer_email}</div>
                  </td>
                  <td className="px-4 py-3 font-medium text-stone-900">{formatMoney(Math.round(o.total * 100))}</td>
                  <td className="px-4 py-3 text-stone-600">{t(`order.payment.${o.payment_method}`)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${statusColor[o.order_status] ?? 'bg-stone-100 text-stone-500'}`}>
                      {t(`order.status.${o.order_status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-500">{formatDate(o.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <select
                        value={o.order_status}
                        onChange={(e) => void changeStatus(o, e.target.value as AdminOrderStatus)}
                        disabled={busyId === o.id}
                        className="rounded border border-stone-300 px-2 py-1 text-xs outline-none focus:border-stone-500"
                        aria-label={t('admin.colStatus')}
                      >
                        {STATUS_ORDER.map((s) => (
                          <option key={s} value={s}>
                            {t(`order.status.${s}`)}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void view(o)}
                        className="rounded p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                        title={t('admin.viewOrder')}
                      >
                        <Eye size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-stone-400">
                    {t('admin.noOrders')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="font-mono text-sm font-semibold text-stone-900">{selected.order_ref}</h2>
                <p className="text-xs text-stone-500">{formatDate(selected.created_at)}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded p-1 text-stone-400 hover:text-stone-700" aria-label={t('common.close')}>
                ✕
              </button>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">{t('admin.colCustomer')}</dt>
                <dd className="text-right text-stone-900">{selected.customer_name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Email</dt>
                <dd className="text-right text-stone-900">{selected.customer_email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">{t('admin.colAddress')}</dt>
                <dd className="text-right text-stone-900">
                  {selected.address_line1}
                  {selected.address_line2 ? `, ${selected.address_line2}` : ''}, {selected.postal_code} {selected.city}, {selected.country}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">{t('order.payment.title')}</dt>
                <dd className="text-right text-stone-900">{t(`order.payment.${selected.payment_method}`)}</dd>
              </div>
              {selected.promo_code && (
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">{t('cart.promoCode')}</dt>
                  <dd className="text-right text-stone-900">{selected.promo_code}</dd>
                </div>
              )}
              {selected.notes && (
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">{t('checkout.notes')}</dt>
                  <dd className="text-right text-stone-900">{selected.notes}</dd>
                </div>
              )}
            </dl>
            <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-stone-500">{t('cart.items')}</h3>
            <ul className="space-y-1 text-sm">
              {(selected.items ?? []).map((it) => (
                <li key={it.id} className="flex justify-between gap-4">
                  <span className="text-stone-700">
                    {it.qty}× {it.product_name}
                    {it.variant_name ? ` / ${it.variant_name}` : ''}
                  </span>
                  <span className="text-stone-900">{formatMoney(Math.round(it.line_total * 100))}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-1 border-t border-stone-200 pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-500">{t('cart.subtotal')}</span>
                <span>{formatMoney(Math.round(selected.subtotal * 100))}</span>
              </div>
              {selected.discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>{t('cart.discount')}</span>
                  <span>-{formatMoney(Math.round(selected.discount * 100))}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500">{t('cart.shipping')}</span>
                <span>{selected.shipping === 0 ? t('cart.free') : formatMoney(Math.round(selected.shipping * 100))}</span>
              </div>
              <div className="flex justify-between font-semibold text-stone-900">
                <span>{t('cart.total')}</span>
                <span>{formatMoney(Math.round(selected.total * 100))}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}