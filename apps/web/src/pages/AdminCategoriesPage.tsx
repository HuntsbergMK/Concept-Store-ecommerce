// Admin: categories list + create/edit (name, slug, parent, description, sort order, active).
// API: GET/POST /api/admin/categories, PUT/DELETE /api/admin/categories/{id}
import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import * as api from '../services/api';
import type { AdminCategory } from '../services/api';
import { ApiRequestError } from '../services/api';
import { useI18n } from '../i18n';

interface CategoryForm {
  name: string;
  slug: string;
  parent_id: string;
  description: string;
  sort_order: string;
  is_active: number;
}

const emptyForm = (): CategoryForm => ({
  name: '',
  slug: '',
  parent_id: '',
  description: '',
  sort_order: '0',
  is_active: 1,
});

export function AdminCategoriesPage() {
  const { t } = useI18n();
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState<CategoryForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminListCategories();
      setCategories(res.categories ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const startEdit = (c: AdminCategory) => {
    setEditingId(c.id);
    setFormVisible(true);
    setForm({
      name: c.name,
      slug: c.slug,
      parent_id: c.parent_id ? String(c.parent_id) : '',
      description: c.description ?? '',
      sort_order: String(c.sort_order ?? 0),
      is_active: c.is_active ? 1 : 0,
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
    if (!form.name.trim()) {
      setError(t('admin.nameRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name,
        slug: form.slug || undefined,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
        description: form.description || null,
        image_path: null,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
      };
      if (editingId === null) {
        await api.adminCreateCategory(payload);
      } else {
        await api.adminUpdateCategory(editingId, payload);
      }
      startCreate();
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: AdminCategory) => {
    if (!window.confirm(t('admin.confirmDelete', { name: c.name }))) return;
    try {
      await api.adminDeleteCategory(c.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    }
  };

  const inputCls =
    'w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500';
  const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500';
  const nameById = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">{t('admin.categoriesTitle')}</h1>
        <button
          type="button"
          onClick={() => { setEditingId(null); setFormVisible(true); setForm(emptyForm()); setError(null); }}
          className="flex items-center gap-1 rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          <Plus size={16} aria-hidden="true" />
          {t('admin.newCategory')}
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
                <th className="px-4 py-3">{t('admin.colName')}</th>
                <th className="px-4 py-3">{t('admin.colSlug')}</th>
                <th className="px-4 py-3">{t('admin.colParent')}</th>
                <th className="px-4 py-3">{t('admin.colProducts')}</th>
                <th className="px-4 py-3">{t('admin.colStatus')}</th>
                <th className="px-4 py-3 text-right">{t('admin.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-stone-900">{c.name}</td>
                  <td className="px-4 py-3 text-stone-500">{c.slug}</td>
                  <td className="px-4 py-3 text-stone-600">
                    {c.parent_id ? nameById.get(c.parent_id) ?? `#${c.parent_id}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-stone-600">{c.product_count ?? 0}</td>
                  <td className="px-4 py-3">
                    {c.is_active ? (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">{t('admin.active')}</span>
                    ) : (
                      <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-500">{t('admin.inactive')}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        className="rounded p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                        title={t('admin.edit')}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(c)}
                        className="rounded p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600"
                        title={t('admin.delete')}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                    {t('admin.noCategories')}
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
              {editingId === null ? t('admin.newCategory') : `${t('admin.editCategory')} #${editingId}`}
            </h2>
            <button type="button" onClick={startCreate} className="rounded p-1 text-stone-400 hover:text-stone-700" title={t('common.close')}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t('admin.fieldName')}</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>{t('admin.fieldSlug')}</label>
              <input className={inputCls} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder={t('admin.slugHint')} />
            </div>
            <div>
              <label className={labelCls}>{t('admin.colParent')}</label>
              <select
                className={inputCls}
                value={form.parent_id}
                onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
              >
                <option value="">{t('admin.noParent')}</option>
                {categories
                  .filter((c) => c.id !== editingId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>{t('admin.sortOrder')}</label>
              <input
                className={inputCls}
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>{t('admin.fieldDescription')}</label>
              <textarea
                rows={2}
                className={inputCls}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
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