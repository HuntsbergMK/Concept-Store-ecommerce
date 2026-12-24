// AdminProductEditPopup — popup-based product editor with full image management.
import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import * as api from '../services/api';
import { X, Upload, GripVertical, Star, Trash2 } from 'lucide-react';

interface VariantRow {
  name: string;
  sku: string;
  price: string;
  stock: string;
}

const emptyVariant = (): VariantRow => ({ name: '', sku: '', price: '', stock: '' });

interface AdminProductEditPopupProps {
  productId: number | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function AdminProductEditPopup({ productId, onClose, onSaved }: AdminProductEditPopupProps) {
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [sku, setSku] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [descHtml, setDescHtml] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [variants, setVariants] = useState<VariantRow[]>([emptyVariant()]);
  const [images, setImages] = useState<any[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [collections, setCollections] = useState<api.AdminCollection[]>([]);
  const [collectionIds, setCollectionIds] = useState<number[]>([]);
  const [looks, setLooks] = useState<api.Look[]>([]);
  const [lookIds, setLookIds] = useState<number[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!productId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const detail = await api.adminGetProduct(productId);
        setName(detail.name);
        setSlug(detail.slug);
        setCategoryId(detail.category_id ?? '');
        setSku(detail.sku ?? '');
        setShortDesc(detail.short_description ?? '');
        setDescHtml(detail.description ?? '');
        setIsActive(detail.is_active === 1);
        setIsFeatured(detail.is_featured === 1);
        setIsNewProduct(detail.is_new === 1);
        setCollectionIds(detail.collection_ids ?? []);
        setLookIds(detail.look_ids ?? []);
        setVariants(
          detail.variants.length
            ? detail.variants.map((v: any) => ({
                name: v.name,
                sku: v.sku,
                price: String(v.price / 100),
                stock: String(v.stock),
              }))
            : [emptyVariant()]
        );
        setImages(detail.images || []);
      } catch (err) {
        console.error('Failed to load product:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [productId]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await api.adminListCategories();
        setCategories(res.categories);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    const loadCollections = async () => {
      try {
        const res = await api.adminListCollections();
        setCollections(res.collections);
      } catch (err) {
        console.error('Failed to load collections:', err);
      }
    };
    loadCollections();
  }, []);

  useEffect(() => {
    const loadLooks = async () => {
      try {
        const res = await api.adminListLooks();
        setLooks(res.looks);
      } catch (err) {
        console.error('Failed to load looks:', err);
      }
    };
    loadLooks();
  }, []);

  const handleSave = async () => {
    if (!name.trim() || !slug.trim() || !categoryId) return;
    // Validate variants: name, sku, price, stock required
    for (const v of variants) {
      if (!v.name.trim() || !v.sku.trim() || !v.price || !v.stock) {
        console.error('Variant missing required fields');
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        category_id: Number(categoryId),
        sku: sku.trim() || null,
        short_description: shortDesc.trim(),
        description: descHtml,
        is_active: isActive ? 1 : 0,
        is_featured: isFeatured ? 1 : 0,
        is_new: isNewProduct ? 1 : 0,
        collection_ids: collectionIds,
        look_ids: lookIds,
        variants: variants.map((v) => ({
          name: v.name.trim(),
          sku: v.sku.trim(),
          price: Math.round(Number(v.price) * 100),
          stock: Math.max(0, Number(v.stock || 0)),
        })),
      };
      
      let newProductId = productId;
      
      if (productId) {
        await api.adminUpdateProduct(productId, payload);
      } else {
        const result = await api.adminCreateProduct(payload);
        newProductId = result.product.id;
      }
      
      // Upload pending files if any
      if (pendingFiles.length > 0 && newProductId) {
        try {
          await api.adminUploadProductImages(newProductId, pendingFiles);
          setPendingFiles([]);
        } catch (err) {
          console.error('Failed to upload pending images:', err);
        }
      }
      
      onSaved();
      onClose();
    } catch (err) {
      console.error('Failed to save product:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImages = async (files: FileList) => {
    const newFiles = Array.from(files);
    
    if (productId) {
      // Existing product - upload immediately
      setUploading(true);
      try {
        const res = await api.adminUploadProductImages(productId, newFiles);
        setImages([...images, ...res.images]);
      } catch (err) {
        console.error('Failed to upload images:', err);
      } finally {
        setUploading(false);
      }
    } else {
      // New product - store as pending
      setPendingFiles([...pendingFiles, ...newFiles]);
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    if (!productId) return;
    try {
      await api.adminDeleteImage(imageId);
      setImages(images.filter((img) => img.id !== imageId));
    } catch (err) {
      console.error('Failed to delete image:', err);
    }
  };

  const handleSetPrimary = async (imageId: number) => {
    if (!productId) return;
    try {
      await api.adminSetPrimaryImage(productId, imageId);
      const primary = images.find((img) => img.id === imageId);
      const others = images.filter((img) => img.id !== imageId);
      setImages(primary ? [primary, ...others] : images);
    } catch (err) {
      console.error('Failed to set primary image:', err);
    }
  };

  const handleReorder = async (direction: 'up' | 'down', index: number) => {
    if (!productId) return;
    const newImages = [...images];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    [newImages[index], newImages[targetIndex]] = [newImages[targetIndex], newImages[index]];
    setImages(newImages);
    try {
      await api.adminReorderProductImages(productId, newImages.map((img) => img.id));
    } catch (err) {
      console.error('Failed to reorder images:', err);
    }
  };

  const updateVariant = (index: number, patch: Partial<VariantRow>) => {
    setVariants(variants.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  };

  const addVariant = () => setVariants([...variants, emptyVariant()]);
  const removeVariant = (index: number) => setVariants(variants.filter((_, i) => i !== index));

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="rounded-2xl bg-white p-8">
          <div className="text-center text-muted">{t('loading')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{productId ? t('admin.editProduct') : t('admin.newProduct')}</h2>
          <button onClick={onClose} className="text-muted hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">{t('admin.productName')}</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">{t('admin.productSlug')}</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">{t('admin.productCategory')}</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')} className="w-full rounded-lg border border-line px-3 py-2 text-sm">
                <option value="">{t('admin.selectCategory')}</option>
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">{t('admin.productSku')}</label>
              <input value={sku} onChange={(e) => setSku(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">{t('admin.productShortDesc')}</label>
            <textarea value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} rows={2} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">{t('admin.productDescHtml')}</label>
            <textarea value={descHtml} onChange={(e) => setDescHtml(e.target.value)} rows={4} className="w-full rounded-lg border border-line px-3 py-2 text-sm font-mono" />
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4" />
              <span className="text-sm">{t('admin.productActive')}</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="h-4 w-4" />
              <span className="text-sm">{t('admin.productFeatured')}</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isNewProduct} onChange={(e) => setIsNewProduct(e.target.checked)} className="h-4 w-4" />
              <span className="text-sm">{t('admin.productNew')}</span>
            </label>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">{t('admin.productCollections')}</label>
            <div className="flex flex-wrap gap-2">
              {collections.map((col) => {
                const checked = collectionIds.includes(col.id);
                return (
                  <label
                    key={col.id}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                      checked ? 'border-accent bg-cream' : 'border-line hover:bg-cream'
                    } ${col.is_active === 0 ? 'opacity-60' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setCollectionIds((prev) =>
                          e.target.checked ? [...prev, col.id] : prev.filter((id) => id !== col.id)
                        )
                      }
                      className="h-4 w-4"
                    />
                    <span>{col.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">{t('admin.productLooks')}</label>
            <div className="flex flex-wrap gap-2">
              {looks.map((look) => {
                const checked = lookIds.includes(look.id);
                return (
                  <label
                    key={look.id}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                      checked ? 'border-accent bg-cream' : 'border-line hover:bg-cream'
                    } ${look.is_active ? '' : 'opacity-60'}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setLookIds((prev) =>
                          e.target.checked ? [...prev, look.id] : prev.filter((id) => id !== look.id)
                        )
                      }
                      className="h-4 w-4"
                    />
                    <span>{look.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">{t('admin.productImages')}</label>
            <div className="space-y-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-cream">
                <Upload className="h-4 w-4" />
                {uploading ? t('admin.uploading') : t('admin.uploadImages')}
                <input type="file" multiple accept="image/*" onChange={(e) => e.target.files && handleUploadImages(e.target.files)} className="hidden" disabled={uploading} />
              </label>

              {productId && images.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {images.map((img: any, index: number) => (
                    <div key={img.id} className="relative rounded-lg border border-line p-3">
                      <img src={img.path.startsWith('http') ? img.path : `/${img.path}`} alt={img.alt} className="mb-2 h-32 w-full rounded object-cover" />
                      <div className="flex items-center justify-between">
                        <div className="flex gap-1">
                          <button onClick={() => handleReorder('up', index)} disabled={index === 0} className="rounded p-1 hover:bg-cream disabled:opacity-30">
                            <GripVertical className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleReorder('down', index)} disabled={index === images.length - 1} className="rounded p-1 hover:bg-cream disabled:opacity-30">
                            <GripVertical className="h-4 w-4 rotate-180" />
                          </button>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => handleSetPrimary(img.id)} className="rounded p-1 text-yellow-600 hover:bg-cream" title={t('admin.setPrimary')}>
                            <Star className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDeleteImage(img.id)} className="rounded p-1 text-red-600 hover:bg-cream" title={t('admin.deleteImage')}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {index === 0 && (
                        <span className="absolute left-2 top-2 rounded bg-yellow-400 px-2 py-1 text-xs font-semibold">
                          {t('admin.primary')}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {pendingFiles.length > 0 && (
                <div className="rounded-lg border border-line p-3">
                  <p className="mb-2 text-sm font-medium">{pendingFiles.length} image(s) ready to upload</p>
                  <div className="flex flex-wrap gap-2">
                    {pendingFiles.map((file, index) => (
                      <div key={index} className="flex items-center gap-2 rounded bg-cream px-2 py-1 text-xs">
                        <span className="truncate max-w-[150px]">{file.name}</span>
                        <button onClick={() => setPendingFiles(pendingFiles.filter((_, i) => i !== index))} className="text-red-600 hover:text-red-800">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium">{t('admin.productVariants')}</label>
              <button onClick={addVariant} className="text-sm text-accent hover:underline">
                + {t('admin.addVariant')}
              </button>
            </div>
            <div className="space-y-2">
              {variants.map((v, index) => (
                <div key={index} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-5">
                  <input placeholder={t('admin.variantName')} value={v.name} onChange={(e) => updateVariant(index, { name: e.target.value })} className="rounded border border-line px-2 py-1 text-sm" />
                  <input placeholder={t('admin.variantSku')} value={v.sku} onChange={(e) => updateVariant(index, { sku: e.target.value })} className="rounded border border-line px-2 py-1 text-sm" />
                  <input placeholder={t('admin.variantPrice')} type="number" step="0.01" value={v.price} onChange={(e) => updateVariant(index, { price: e.target.value })} className="rounded border border-line px-2 py-1 text-sm" />
                  <input placeholder={t('admin.variantStock')} type="number" value={v.stock} onChange={(e) => updateVariant(index, { stock: e.target.value })} className="rounded border border-line px-2 py-1 text-sm" />
                  <button onClick={() => removeVariant(index)} className="rounded p-1 text-red-600 hover:bg-cream">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button onClick={onClose} className="rounded-full border border-line px-5 py-2 text-sm font-medium hover:bg-cream">
              {t('cancel')}
            </button>
            <button onClick={handleSave} disabled={saving} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-dark disabled:opacity-50">
              {saving ? t('saving') : t('save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
