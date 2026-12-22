// Admin: products list (card grid) + create/edit popup.
// API: GET/POST /api/admin/products, GET/PUT/DELETE /api/admin/products/{id},
//      POST /api/admin/products/{id}/images (multipart images[]), DELETE /api/admin/images/{id}
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import * as api from '../services/api';
import type { AdminProductRow, AdminCategory } from '../services/api';
import { ApiRequestError } from '../services/api';
import { formatMoney } from '../utils/format';
import { useI18n } from '../i18n';
import AdminProductEditPopup from './AdminProductEditPopup';

export function AdminProductsPage() {
  const { t } = useI18n();
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<number | ''>('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.adminListProducts(search.trim() || undefined, categoryFilter || undefined),
        api.adminListCategories(),
      ]);
      setProducts(prodRes.items ?? []);
      setCategories(catRes.categories ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('admin.errorLoad'));
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const startCreate = () => {
    setEditingId(null);
    setPopupOpen(true);
    setError(null);
  };

  const startEdit = (row: AdminProductRow) => {
    setEditingId(row.id);
    setPopupOpen(true);
    setError(null);
  };

  const onSaved = () => {
    void load();
    setPopupOpen(false);
    setEditingId(null);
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

  const sorted = useMemo(
    () => [...products].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)),
    [products],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-stone-900">{t('admin.productsTitle')}</h1>
        <button
          type="button"
          onClick={startCreate}
          className="flex items-center gap-1 rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          <Plus size={16} aria-hidden="true" />
          {t('admin.newProduct')}
        </button>
      </div>

      {/* Filters bar */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admin.searchPlaceholder')}
            className="w-full rounded border border-stone-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value === '' ? '' : Number(e.target.value))}
          className="rounded border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-500"
        >
          <option value="">{t('admin.allCategories')}</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-stone-500">{t('common.loading')}</p>
      ) : sorted.length === 0 ? (
        <div className="rounded-lg border border-stone-200 bg-white px-4 py-12 text-center text-stone-400">
          {t('admin.noProducts')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sorted.map((row) => (
            <div
              key={row.id}
              className="group relative flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white transition-shadow hover:shadow-md"
            >
              {/* Image */}
              <div className="aspect-square overflow-hidden bg-stone-100">
                {row.image_path ? (
                  <img
                    src={row.image_path.startsWith('http') ? row.image_path : `/uploads/${row.image_path.replace(/^\/?uploads\//, '')}`}
                    alt={row.name}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-stone-300">
                    <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex flex-1 flex-col p-4">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="line-clamp-2 font-medium text-stone-900">{row.name}</h3>
                  {row.is_active ? (
                    <span className="shrink-0 rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                      {t('admin.active')}
                    </span>
                  ) : (
                    <span className="shrink-0 rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-500">
                      {t('admin.inactive')}
                    </span>
                  )}
                </div>

                <div className="mb-3 space-y-1 text-sm text-stone-600">
                  <div className="flex justify-between">
                    <span>{t('admin.colCategory')}:</span>
                    <span className="font-medium">{row.category_name ?? '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('admin.colPrice')}:</span>
                    <span className="font-medium">
                      {row.min_price_minor != null ? formatMoney(row.min_price_minor) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('admin.colStock')}:</span>
                    <span className="font-medium">{row.total_stock ?? 0}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-auto flex items-center gap-2 border-t border-stone-100 pt-3">
                  <button
                    type="button"
                    onClick={() => void startEdit(row)}
                    className="flex flex-1 items-center justify-center gap-1 rounded border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <Pencil size={14} aria-hidden="true" />
                    {t('admin.edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(row)}
                    className="flex items-center justify-center rounded border border-red-200 px-3 py-1.5 text-red-500 hover:bg-red-50 hover:text-red-600"
                    title={t('admin.delete')}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {popupOpen && (
        <AdminProductEditPopup
          productId={editingId}
          onClose={() => setPopupOpen(false)}
          onSaved={onSaved}
        />
      )}
    </div>
  );
}