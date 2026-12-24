// Admin: collections list + create/edit (name, slug, description, sort order, active).
// API: GET/POST /api/admin/collections, PUT/DELETE /api/admin/collections/{id}
import { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import * as api from '../services/api';
import type { AdminCollection } from '../services/api';
import { ApiRequestError } from '../services/api';
import { useI18n } from '../i18n';

interface CollectionForm {
  name: string;
  slug: string;
  description: string;
  sort_order: string;
  is_active: number;
  image_path: string | null;
}

const emptyForm = (): CollectionForm => ({
  name: '',
  slug: '',
  description: '',
  sort_order: '0',
  is_active: 1,
  image_path: null,
});

export function AdminCollectionsPage() {
  const { t } = useI18n();
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState<CollectionForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminListCollections();
      setCollections(res.collections ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const startEdit = (c: AdminCollection) => {
    setEditingId(c.id);
    setFormVisible(true);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description ?? '',
      sort_order: String(c.sort_order ?? 0),
      is_active: c.is_active ? 1 : 0,
      image_path: c.image_path ?? null,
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
        image_path: form.image_path,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
      };
      if (editingId === null) {
        await api.adminCreateCollection(payload);
      } else {
        await api.adminUpdateCollection(editingId, payload);
      }
      startCreate();
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: AdminCollection) => {
    if (!window.confirm(t('admin.confirmDelete', { name: c.name }))) return;
    try {
      await api.adminDeleteCollection(c.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    }
  };

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const uploadImage = async (file: File) => {
    if (editingId === null) {
      // No saved collection yet — stash locally; sent on save via image_path.
      setForm((f) => ({ ...f, image_path: null }));
      return;
    }
    setUploading(true);
    setError(null);
    try {
      await api.adminUploadCollectionImage(editingId, file);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorSave'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const inputCls =
    'w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500';
  const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">{t('admin.collectionsTitle')}</h1>
        <button
          type="button"
          onClick={() => { setEditingId(null); setFormVisible(true); setForm(emptyForm()); setError(null); }}
          className="flex items-center gap-1 rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          <Plus size={16} aria-hidden="true" />
          {t('admin.newCollection')}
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
              {collections.map((c) => (
                <tr key={c.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-stone-900">{c.name}</td>
                  <td className="px-4 py-3 text-stone-500">{c.slug}</td>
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
              {collections.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-stone-400">
                    {t('admin.noCollections')}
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
              {editingId === null ? t('admin.newCollection') : `${t('admin.editCollection')} #${editingId}`}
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
            <div className="sm:col-span-2">
              <span className={labelCls}>{t('admin.fieldImage')}</span>
              <div className="flex items-center gap-3">
                {form.image_path ? (
                  <img
                    src={form.image_path.startsWith('http') ? form.image_path : `/uploads/${form.image_path.replace(/^\/?uploads\//, '')}`}
                    alt={form.name || t('admin.fieldImage')}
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
                  disabled={uploading}
                  className="rounded border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                >
                  {uploading ? t('common.loading') : t('admin.uploadImage')}
                </button>
                {form.image_path && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, image_path: null })}
                    className="rounded border border-red-300 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    {t('admin.delete')}
                  </button>
                )}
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