// Admin: brands list + create/edit (name, slug, logo, picture, description, sort order, active).
// API: GET/POST /api/admin/brands, PUT/DELETE /api/admin/brands/{id},
//      POST /api/admin/brands/{id}/image (picture), POST /api/admin/brands/{id}/logo
import { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import * as api from '../services/api';
import type { Brand } from '../types';
import { ApiRequestError } from '../services/api';
import { useI18n } from '../i18n';

interface BrandForm {
  name: string;
  slug: string;
  description: string;
  sort_order: string;
  is_active: number;
  logo_path: string | null;
  image_path: string | null;
}

const emptyForm = (): BrandForm => ({
  name: '',
  slug: '',
  description: '',
  sort_order: '0',
  is_active: 1,
  logo_path: null,
  image_path: null,
});

export function AdminBrandsPage() {
  const { t } = useI18n();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState<BrandForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminListBrands();
      setBrands(res.brands ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const startEdit = (b: Brand) => {
    setEditingId(b.id);
    setFormVisible(true);
    setForm({
      name: b.name,
      slug: b.slug,
      description: b.description ?? '',
      sort_order: String(b.sort_order ?? 0),
      is_active: b.is_active ? 1 : 0,
      logo_path: b.logo_path ?? null,
      image_path: b.image_path ?? null,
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
        description: form.description || null,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
      };
      if (editingId === null) {
        await api.adminCreateBrand(payload);
      } else {
        await api.adminUpdateBrand(editingId, payload);
      }
      startCreate();
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (b: Brand) => {
    if (!window.confirm(t('admin.confirmDelete', { name: b.name }))) return;
    try {
      await api.adminDeleteBrand(b.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    }
  };

  // Picture upload (full-width editorial image).
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const uploadImage = async (file: File) => {
    if (editingId === null) {
      // No saved brand yet — nothing to upload against; ignore like collections.
      return;
    }
    setUploading(true);
    setError(null);
    try {
      await api.adminUploadBrandImage(editingId, file);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  // Logo upload (small mark shown beside the brand name).
  const logoRef = useRef<HTMLInputElement | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const uploadLogo = async (file: File) => {
    if (editingId === null) return;
    setUploadingLogo(true);
    setError(null);
    try {
      await api.adminUploadBrandLogo(editingId, file);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setUploadingLogo(false);
      if (logoRef.current) logoRef.current.value = '';
    }
  };

  const inputCls =
    'w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500';
  const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">{t('admin.brandsTitle')}</h1>
        <button
          type="button"
          onClick={() => { setEditingId(null); setFormVisible(true); setForm(emptyForm()); setError(null); }}
          className="flex items-center gap-1 rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          <Plus size={16} aria-hidden="true" />
          {t('admin.newBrand')}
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
                <th className="px-4 py-3">{t('admin.colStatus')}</th>
                <th className="px-4 py-3 text-right">{t('admin.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {brands.map((b) => (
                <tr key={b.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {b.logo_path ? (
                        <img
                          src={b.logo_path.startsWith('http') ? b.logo_path : `/uploads/${b.logo_path.replace(/^\/?uploads\//, '')}`}
                          alt={b.name}
                          className="h-10 w-10 rounded border border-stone-200 object-contain"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded border border-dashed border-stone-300 text-stone-300">
                          <ImagePlus size={14} aria-hidden="true" />
                        </div>
                      )}
                      <span className="font-medium text-stone-900">{b.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-stone-500">{b.slug}</td>
                  <td className="px-4 py-3">
                    {b.is_active ? (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">{t('admin.active')}</span>
                    ) : (
                      <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-500">{t('admin.inactive')}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(b)}
                        className="rounded p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                        title={t('admin.edit')}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(b)}
                        className="rounded p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600"
                        title={t('admin.delete')}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {brands.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-stone-400">
                    {t('admin.noBrands')}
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
              {editingId === null ? t('admin.newBrand') : `${t('admin.editBrand')} #${editingId}`}
            </h2>
            <button type="button" onClick={startCreate} className="rounded p-1 text-stone-400 hover:text-stone-700" title={t('common.close')}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t('admin.brandName')}</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>{t('admin.brandSlug')}</label>
              <input className={inputCls} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder={t('admin.slugHint')} />
            </div>
            <div>
              <label className={labelCls}>{t('admin.brandSortOrder')}</label>
              <input
                className={inputCls}
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-stone-700 sm:pt-6">
              <input
                type="checkbox"
                checked={form.is_active === 1}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked ? 1 : 0 })}
              />
              {t('admin.brandActive')}
            </label>
            <div className="sm:col-span-2">
              <label className={labelCls}>{t('admin.brandDescription')}</label>
              <textarea
                rows={4}
                className={inputCls}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <span className={labelCls}>{t('admin.brandLogo')}</span>
              <div className="flex items-center gap-3">
                {form.logo_path ? (
                  <img
                    src={form.logo_path.startsWith('http') ? form.logo_path : `/uploads/${form.logo_path.replace(/^\/?uploads\//, '')}`}
                    alt={form.name || t('admin.brandLogo')}
                    className="h-12 w-12 rounded border border-stone-200 object-contain"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded border border-dashed border-stone-300 text-stone-300">
                    <ImagePlus size={18} aria-hidden="true" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => logoRef.current?.click()}
                  disabled={uploadingLogo || editingId === null}
                  className="rounded border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                >
                  {uploadingLogo ? t('common.loading') : t('admin.uploadLogo')}
                </button>
                <input
                  ref={logoRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadLogo(f);
                  }}
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <span className={labelCls}>{t('admin.brandImage')}</span>
              <div className="flex items-center gap-3">
                {form.image_path ? (
                  <img
                    src={form.image_path.startsWith('http') ? form.image_path : `/uploads/${form.image_path.replace(/^\/?uploads\//, '')}`}
                    alt={form.name || t('admin.brandImage')}
                    className="h-16 w-16 rounded border border-stone-200 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded border border-dashed border-stone-300 text-stone-300">
                    <ImagePlus size={20} aria-hidden="true" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading || editingId === null}
                  className="rounded border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                >
                  {uploading ? t('common.loading') : t('admin.uploadImage')}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadImage(f);
                  }}
                />
              </div>
            </div>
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