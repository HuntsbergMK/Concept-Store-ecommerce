// Admin: promo codes list + create/edit (code, type percent|fixed, value, dates, max uses).
// API: GET/POST /api/admin/promos, PUT/DELETE /api/admin/promos/{id}
import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import * as api from '../services/api';
import type { AdminPromo } from '../services/api';
import { ApiRequestError } from '../services/api';
import { formatMoney, formatDate } from '../utils/format';
import { useI18n } from '../i18n';

interface PromoForm {
  code: string;
  name: string;
  discount_type: 'percent' | 'fixed';
  discount_value: string; // percent: 1..100 | fixed: MINOR units
  min_subtotal_minor: string;
  max_uses: string;
  starts_at: string;
  expires_at: string;
  is_active: number;
}

const emptyForm = (): PromoForm => ({
  code: '',
  name: '',
  discount_type: 'percent',
  discount_value: '',
  min_subtotal_minor: '',
  max_uses: '',
  starts_at: '',
  expires_at: '',
  is_active: 1,
});

export function AdminPromosPage() {
  const { t } = useI18n();
  const [promos, setPromos] = useState<AdminPromo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState<PromoForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminListPromos();
      setPromos(res.promos ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const startEdit = (p: AdminPromo) => {
    setEditingId(p.id);
    setFormVisible(true);
    setForm({
      code: p.code,
      name: p.name ?? '',
      discount_type: p.discount_type,
      discount_value: String(p.discount_value),
      min_subtotal_minor: p.min_subtotal_minor != null ? String(p.min_subtotal_minor) : '',
      max_uses: p.max_uses != null ? String(p.max_uses) : '',
      starts_at: p.starts_at ? p.starts_at.slice(0, 10) : '',
      expires_at: p.expires_at ? p.expires_at.slice(0, 10) : '',
      is_active: p.is_active ? 1 : 0,
    });
    setError(null);
  };

  const startCreate = () => {
    setEditingId(null);
    setFormVisible(false);
    setForm(emptyForm());
    setError(null);
  };

  const save = async () => {
    if (!form.code.trim()) {
      setError(t('admin.promoCodeRequired'));
      return;
    }
    if (!form.discount_value || Number(form.discount_value) <= 0) {
      setError(t('admin.discountValueRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim() || null,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        min_subtotal_minor: form.min_subtotal_minor ? Number(form.min_subtotal_minor) : null,
        max_uses: form.max_uses ? Number(form.max_uses) : null,
        starts_at: form.starts_at || null,
        expires_at: form.expires_at || null,
        is_active: form.is_active,
      };
      if (editingId === null) {
        await api.adminCreatePromo(payload);
      } else {
        await api.adminUpdatePromo(editingId, payload);
      }
      startCreate();
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: AdminPromo) => {
    if (!window.confirm(t('admin.confirmDeletePromo', { code: p.code }))) return;
    try {
      await api.adminDeletePromo(p.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    }
  };

  const inputCls =
    'w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500';
  const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">{t('admin.promosTitle')}</h1>
        <button
          type="button"
          onClick={() => { setEditingId(null); setFormVisible(true); setForm(emptyForm()); setError(null); }}
          className="flex items-center gap-1 rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          <Plus size={16} aria-hidden="true" />
          {t('admin.newPromo')}
        </button>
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
                <th className="px-4 py-3">{t('admin.colCode')}</th>
                <th className="px-4 py-3">{t('admin.colDiscount')}</th>
                <th className="px-4 py-3">{t('admin.colUsed')}</th>
                <th className="px-4 py-3">{t('admin.colExpires')}</th>
                <th className="px-4 py-3">{t('admin.colStatus')}</th>
                <th className="px-4 py-3 text-right">{t('admin.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {promos.map((p) => (
                <tr key={p.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-mono text-sm font-semibold text-stone-900">{p.code}</div>
                    {p.name && <div className="text-xs text-stone-400">{p.name}</div>}
                  </td>
                  <td className="px-4 py-3 text-stone-700">
                    {p.discount_type === 'percent'
                      ? `${p.discount_value}%`
                      : formatMoney(p.discount_value)}
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    {p.used_count}
                    {p.max_uses != null ? ` / ${p.max_uses}` : ''}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-500">{p.expires_at ? formatDate(p.expires_at) : '—'}</td>
                  <td className="px-4 py-3">
                    {p.is_active ? (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">{t('admin.active')}</span>
                    ) : (
                      <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-500">{t('admin.inactive')}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="rounded p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                        title={t('admin.edit')}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(p)}
                        className="rounded p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600"
                        title={t('admin.delete')}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {promos.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                    {t('admin.noPromos')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {(formVisible || editingId !== null) && (
        <div className="mt-8 rounded-lg border border-stone-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900">
              {editingId === null ? t('admin.newPromo') : `${t('admin.editPromo')} #${editingId}`}
            </h2>
            <button type="button" onClick={startCreate} className="rounded p-1 text-stone-400 hover:text-stone-700" title={t('common.close')}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t('admin.fieldCode')}</label>
              <input
                className={`${inputCls} font-mono uppercase`}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="SUMMER20"
              />
            </div>
            <div>
              <label className={labelCls}>{t('admin.fieldPromoName')}</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>{t('admin.discountType')}</label>
              <select
                className={inputCls}
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value as 'percent' | 'fixed' })}
              >
                <option value="percent">{t('admin.percent')}</option>
                <option value="fixed">{t('admin.fixed')}</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>
                {form.discount_type === 'percent' ? t('admin.percentValue') : t('admin.fixedValueMinor')}
              </label>
              <input
                className={inputCls}
                type="number"
                min={1}
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>{t('admin.minSubtotal')}</label>
              <input
                className={inputCls}
                type="number"
                min={0}
                value={form.min_subtotal_minor}
                onChange={(e) => setForm({ ...form, min_subtotal_minor: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>{t('admin.maxUses')}</label>
              <input
                className={inputCls}
                type="number"
                min={0}
                value={form.max_uses}
                onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>{t('admin.startsAt')}</label>
              <input
                className={inputCls}
                type="date"
                value={form.starts_at}
                onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>{t('admin.expiresAt')}</label>
              <input
                className={inputCls}
                type="date"
                value={form.expires_at}
                onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={form.is_active === 1}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked ? 1 : 0 })}
              />
              {t('admin.active')}
            </label>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={startCreate}
              className="rounded border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving}
              className="rounded bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
            >
              {saving ? t('common.loading') : t('admin.save')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}