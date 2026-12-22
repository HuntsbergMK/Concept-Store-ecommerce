import { useEffect, useState } from 'react';
import { Check, ChevronLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useI18n } from '../i18n';
import { useCart } from '../context/cart';
import * as api from '../services/api';
import { formatMoney, formatMoneyFromEur, clampQty } from '../utils/format';
import type { Product } from '../types';

interface ProductPageProps {
  slug?: string;
}

export function ProductPage({ slug }: ProductPageProps) {
  const { t, lang } = useI18n();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [imgIndex, setImgIndex] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getProduct(slug)
      .then((p) => {
        if (cancelled) return;
        setProduct(p);
        const active = p.variants.filter((v) => v.is_active && v.stock > 0);
        setSelectedVariant(active.length > 0 ? active[0]!.id : p.variants[0]?.id ?? null);
        setQty(1);
        setImgIndex(0);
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
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6" role="status" aria-label={t('common.loading')}>
        <div className="grid animate-pulse gap-8 lg:grid-cols-2">
          <div className="aspect-square rounded-xl bg-stone-200" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 rounded bg-stone-200" />
            <div className="h-4 w-1/3 rounded bg-stone-200" />
            <div className="h-24 rounded bg-stone-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6">
        <p className="text-lg font-semibold">{t('common.error')}</p>
        <a href="#/category/" className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent">
          {t('cart.emptyCta')}
        </a>
      </div>
    );
  }

  const locale = lang === 'mk' ? 'mk-MK' : 'en-GB';
  const activeVariants = product.variants.filter((v) => v.is_active);
  const variant = activeVariants.find((v) => v.id === selectedVariant) ?? null;
  const inStock = variant ? variant.stock > 0 : false;
  const images = product.images;

  const handleAdd = async () => {
    if (!variant || !inStock) return;
    setAdding(true);
    try {
      await add(variant.id, qty);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={() => window.history.back()}
        className="mb-6 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-accent"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
        {t('common.back')}
      </button>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="aspect-square overflow-hidden rounded-xl bg-stone-100">
            {images.length > 0 && images[imgIndex] ? (
              <img
                src={images[imgIndex]!.path.startsWith('http') ? images[imgIndex]!.path : `/${images[imgIndex]!.path}`}
                alt={images[imgIndex]!.alt || product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-stone-300">
                <ShoppingBag className="h-16 w-16" aria-hidden />
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto" role="group" aria-label="Product images">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setImgIndex(i)}
                  aria-label={`${t('product.description')} ${i + 1}`}
                  aria-current={i === imgIndex}
                  className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 ${
                    i === imgIndex ? 'border-accent' : 'border-transparent'
                  }`}
                >
                  <img src={img.path.startsWith('http') ? img.path : `/${img.path}`} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.is_new && (
            <span className="mb-2 inline-block rounded-full bg-brand px-3 py-1 text-xs font-semibold uppercase text-white">
              {t('product.new')}
            </span>
          )}
          <h1 className="text-3xl font-bold">{product.name}</h1>
          <p className="mt-2 text-2xl font-bold text-accent">
            {formatMoneyFromEur(variant ? variant.price_minor : product.min_price_minor, locale)}
          </p>
          <p className="mt-1 text-sm text-stone-500">
            ≈ {formatMoney(variant ? variant.price_minor : product.min_price_minor, 'EUR', locale)}
          </p>

          {/* Stock indicator */}
          <p className="mt-2 text-sm" aria-live="polite">
            {!variant || variant.stock === 0 ? (
              <span className="font-medium text-red-600">{t('product.outOfStock')}</span>
            ) : variant.stock <= 5 ? (
              <span className="font-medium text-amber-600">{t('product.lowStock', { count: variant.stock })}</span>
            ) : (
              <span className="font-medium text-green-700">{t('product.inStock')}</span>
            )}
          </p>

          {/* Variant selector */}
          {activeVariants.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold">{t('product.variants')}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('product.variants')}>
                {activeVariants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={v.id === selectedVariant}
                    disabled={v.stock === 0}
                    onClick={() => {
                      setSelectedVariant(v.id);
                      setQty(1);
                    }}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                      v.id === selectedVariant
                        ? 'border-accent bg-orange-50 text-accent'
                        : 'border-stone-300 hover:border-accent'
                    } disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + add to cart */}
          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-lg border border-stone-300">
              <button
                type="button"
                className="p-2.5 hover:bg-stone-100 disabled:opacity-40"
                aria-label={`${t('product.qty')} −1`}
                disabled={qty <= 1}
                onClick={() => setQty((q) => q - 1)}
              >
                <Minus className="h-4 w-4" aria-hidden />
              </button>
              <span className="w-10 text-center text-sm font-semibold" aria-label={t('product.qty')}>
                {qty}
              </span>
              <button
                type="button"
                className="p-2.5 hover:bg-stone-100 disabled:opacity-40"
                aria-label={`${t('product.qty')} +1`}
                disabled={!variant || qty >= variant.stock}
                onClick={() => variant && setQty((q) => clampQty(q + 1, variant.stock))}
              >
                <Plus className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <button
              type="button"
              disabled={!variant || !inStock || adding}
              onClick={handleAdd}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              {added ? <Check className="h-4 w-4" aria-hidden /> : null}
              {added ? t('product.added') : adding ? t('common.loading') : t('product.addToCart')}
            </button>
          </div>

          {/* Description */}
          {product.description_html && (
            <div className="mt-8">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-400">
                {t('product.description')}
              </h2>
              <div
                className="prose prose-sm max-w-none text-stone-600"
                dangerouslySetInnerHTML={{ __html: product.description_html }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}