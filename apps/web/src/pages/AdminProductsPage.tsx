// Admin: products list + create/edit form with variant sub-editor.
// API: GET/POST /api/admin/products, GET/PUT/DELETE /api/admin/products/{id},
//      POST /api/admin/products/{id}/images (multipart images[]), DELETE /api/admin/images/{id}
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import * as api from '../services/api';
import type { AdminProductPayload, AdminProductRow, AdminCategory } from '../services/api';
import { ApiRequestError } from '../services/api';
import { formatMoney } from '../utils/format';
import { useI18n } from '../i18n';

interface VariantDraft {
  id?: number;
  name: string;
  sku: string;
  price: string; // minor units, as integer text
  stock: string;
  is_active: number;
  attributes: string;
}

const emptyVariant = (): VariantDraft => ({ name: '', sku: '', price: '', stock: '0', is_active: 1, attributes: '' });

interface ProductForm {
  name: string;
  slug: string;
  category_id: string;
  sku: string;
  short_description: string;
  description: string;
  is_active: number;
  is_featured: number;
  is_new: number;
  variants: VariantDraft[];
}

const emptyForm = (): ProductForm => ({
  name: '',
  slug: '',
  category_id: '',
  sku: '',
  short_description: '',
  description: '',
  is_active: 1,
  is_featured: 0,
  is_new: 0,
  variants: [emptyVariant()],
});

function toPayload(form: ProductForm): AdminProductPayload {
  return {
    name: form.name,
    slug: form.slug || undefined,
    category_id: form.category_id ? Number(form.category_id) : null,
    sku: form.sku || null,
    short_description: form.short_description || undefined,
    description: form.description || null,
    is_active: form.is_active,
    is_featured: form.is_featured,
    is_new: form.is_new,
    variants: form.variants.map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      price: Number(v.price),
      stock: Number(v.stock),
      is_active: v.is_active,
      attributes: v.attributes.trim() ? v.attributes : null,
    })),
  };
}

export function AdminProductsPage() {
  const { t } = useI18n();
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.adminListProducts(search.trim() || undefined),
        api.adminListCategories(),
      ]);
      setProducts(prodRes.items ?? []);
      setCategories(catRes.categories ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    } finally {
      setLoading(false);
    }
  }, [search, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setError(null);
  };

  const startEdit = async (row: AdminProductRow) => {
    setEditingId(row.id);
    setError(null);
    try {
      const detail = await api.adminGetProduct(row.id);
      setForm({
        name: detail.name,
        slug: detail.slug ?? '',
        category_id: detail.category_id ? String(detail.category_id) : '',
        sku: detail.sku ?? '',
        short_description: detail.short_description ?? '',
        description: detail.description ?? '',
        is_active: detail.is_active ? 1 : 0,
        is_featured: detail.is_featured ? 1 : 0,
        is_new: detail.is_new ? 1 : 0,
        variants: (detail.variants ?? []).map((v) => ({
          id: v.id,
          name: v.name,
          sku: v.sku,
          price: String(v.price),
          stock: String(v.stock),
          is_active: v.is_active ? 1 : 0,
          attributes: v.attributes ?? '',
        })),
      });
      if ((detail.variants ?? []).length === 0) setForm((f) => ({ ...f, variants: [emptyVariant()] }));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    }
  };

  const save = async () => {
    if (!form.name.trim()) {
      setError(t('admin.nameRequired'));
      return;
    }
    if (form.variants.some((v) => !v.name.trim() || !v.sku.trim() || v.price === '')) {
      setError(t('admin.variantRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = toPayload(form);
      if (editingId === null) {
        const res = await api.adminCreateProduct(payload);
        setEditingId(res.product.id);
      } else {
        await api.adminUpdateProduct(editingId, payload);
      }
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: AdminProductRow) => {
    if (!window.confirm(t('admin.confirmDelete', { name: row.name }))) return;
    try {
      await api.adminDeleteProduct(row.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    }
  };

  const onUploadImages = async (productId: number, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingId(productId);
    try {
      await api.adminUploadProductImages(productId, Array.from(files));
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setUploadingId(null);
    }
  };

  const setVariant = (idx: number, patch: Partial<VariantDraft>) => {
    setForm((f) => {
      const variants = [...f.variants];
      const cur = variants[idx];
      if (!cur) return f;
      variants[idx] = { ...cur, ...patch };
      return { ...f, variants };
    });
  };

  const inputCls =
    'w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500';
  const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500';

  const sorted = useMemo(
    () => [...products].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)),
    [products],
  );

  const formOpen = editingId !== null || form.name !== '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-stone-900">{t('admin.productsTitle')}</h1>
        <div className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admin.searchPlaceholder')}
            className="w-48 rounded border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-500"
          />
          <button
            type="button"
            onClick={startCreate}
            className="flex items-center gap-1 rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
          >
            <Plus size={16} aria-hidden="true" />
            {t('admin.newProduct')}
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
                <th className="px-4 py-3">{t('admin.colProduct')}</th>
                <th className="px-4 py-3">{t('admin.colCategory')}</th>
                <th className="px-4 py-3">{t('admin.colPrice')}</th>
                <th className="px-4 py-3">{t('admin.colStock')}</th>
                <th className="px-4 py-3">{t('admin.colStatus')}</th>
                <th className="px-4 py-3 text-right">{t('admin.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr key={row.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-stone-900">{row.name}</div>
                    <div className="text-xs text-stone-400">{row.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-stone-600">{row.category_name ?? '—'}</td>
                  <td className="px-4 py-3 text-stone-600">
                    {row.min_price_minor != null ? formatMoney(row.min_price_minor) : '—'}
                  </td>
                  <td className="px-4 py-3 text-stone-600">{row.total_stock ?? 0}</td>
                  <td className="px-4 py-3">
                    {row.is_active ? (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                        {t('admin.active')}
                      </span>
                    ) : (
                      <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-500">
                        {t('admin.inactive')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <label
                        className="flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs text-stone-600 hover:bg-stone-100"
                        title={t('admin.uploadImages')}
                      >
                        <Upload size={14} aria-hidden="true" />
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void onUploadImages(row.id, e.target.files)}
                          disabled={uploadingId === row.id}
                        />
                        {uploadingId === row.id ? '…' : ''}
                      </label>
                      <button
                        type="button"
                        onClick={() => void startEdit(row)}
                        className="rounded p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                        title={t('admin.edit')}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(row)}
                        className="rounded p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600"
                        title={t('admin.delete')}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                    {t('admin.noProducts')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/edit form */}
      {formOpen && (
        <div className="mt-8 rounded-lg border border-stone-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900">
              {editingId === null ? t('admin.newProduct') : `${t('admin.editProduct')} #${editingId}`}
            </h2>
            <button type="button" onClick={startCreate} className="rounded p-1 text-stone-400 hover:text-stone-700" title={t('common.close')}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls}>{t('admin.fieldName')}</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>{t('admin.fieldSlug')}</label>
              <input className={inputCls} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder={t('admin.slugHint')} />
            </div>
            <div>
              <label className={labelCls}>{t('admin.fieldCategory')}</label>
              <select
                className={inputCls}
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              >
                <option value="">{t('admin.noCategory')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>{t('admin.fieldSku')}</label>
              <input className={inputCls} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>{t('admin.fieldShortDesc')}</label>
              <input
                className={inputCls}
                value={form.short_description}
                onChange={(e) => setForm({ ...form, short_description: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>{t('admin.fieldDescription')}</label>
              <textarea
                rows={4}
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
            <label className="flex items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={form.is_featured === 1}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked ? 1 : 0 })}
              />
              {t('admin.featured')}
            </label>
            <label className="flex items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={form.is_new === 1}
                onChange={(e) => setForm({ ...form, is_new: e.target.checked ? 1 : 0 })}
              />
              {t('admin.newBadge')}
            </label>
          </div>

          <h3 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-stone-500">
            {t('admin.variantsTitle')}
          </h3>
          <div className="space-y-2">
            {form.variants.map((v, idx) => (
              <div key={idx} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_1fr_90px_80px_70px_32px]">
                <input
                  className={inputCls}
                  value={v.name}
                  placeholder={t('admin.variantName')}
                  onChange={(e) => setVariant(idx, { name: e.target.value })}
                />
                <input
                  className={inputCls}
                  value={v.sku}
                  placeholder="SKU"
                  onChange={(e) => setVariant(idx, { sku: e.target.value })}
                />
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  value={v.price}
                  placeholder={t('admin.priceMinor')}
                  onChange={(e) => setVariant(idx, { price: e.target.value })}
                />
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  value={v.stock}
                  placeholder={t('admin.stock')}
                  onChange={(e) => setVariant(idx, { stock: e.target.value })}
                />
                <label className="flex items-center gap-1 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={v.is_active === 1}
                    onChange={(e) => setVariant(idx, { is_active: e.target.checked ? 1 : 0 })}
                  />
                  {t('admin.on')}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== idx) }))
                  }
                  className="justify-self-end rounded p-1.5 text-red-400 hover:bg-red-50"
                  title={t('admin.deleteVariant')}
                  disabled={form.variants.length <= 1}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, emptyVariant()] }))}
            className="mt-2 flex items-center gap-1 text-sm font-medium text-brand hover:text-orange-700"
          >
            <Plus size={15} aria-hidden="true" />
            {t('admin.addVariant')}
          </button>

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