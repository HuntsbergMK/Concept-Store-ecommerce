import { useEffect, useRef, useState } from 'react';
import { Check, ShoppingBag, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { formatMoney, formatMoneyFromEur } from '../utils/format';
import { useCart } from '../context/cart';
import * as api from '../services/api';
import type { ProductSummary, ProductVariant } from '../types';

export function ProductCard({ product }: { product: ProductSummary }) {
  const { t, lang } = useI18n();
  const { refresh } = useCart();
  const [adding, setAdding] = useState(false);
  const [showVariantPopup, setShowVariantPopup] = useState(false);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [popupImage, setPopupImage] = useState<string | null>(null);
  const [showQuickView, setShowQuickView] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  const priceMkd = formatMoneyFromEur(product.price_minor, lang === 'mk' ? 'mk-MK' : 'en-GB');
  const priceEur = formatMoney(product.price_minor, 'EUR', lang === 'mk' ? 'mk-MK' : 'en-GB');

  // Close popup when clicking outside
  useEffect(() => {
    if (!showVariantPopup && !showQuickView) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setShowVariantPopup(false);
        setShowQuickView(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showVariantPopup, showQuickView]);

  // Fetch variants when popup opens
  useEffect(() => {
    if (!showVariantPopup) return;
    setLoadingVariants(true);
    api
      .getProduct(product.slug)
      .then((p) => {
        const activeVariants = p.variants.filter((v) => v.is_active);
        setVariants(activeVariants);
        // Use first image from detail, or fall back to product summary image
        const imgPath = p.images?.[0]?.path || product.image;
        setPopupImage(imgPath);
        // Pre-select the cheapest variant
        if (activeVariants.length > 0) {
          const cheapest = activeVariants.reduce((min, v) =>
            v.price_minor < min.price_minor ? v : min
          );
          setSelectedVariantId(cheapest.id);
        }
      })
      .catch(() => {
        // If fetch fails, fall back to direct add with variant_id from summary
        if (product.variant_id) {
          handleAddVariant(product.variant_id);
        }
      })
      .finally(() => setLoadingVariants(false));
  }, [showVariantPopup, product.slug, product.variant_id, product.image]);

  const handleAddVariant = async (variantId: number) => {
    setAdding(true);
    try {
      await api.addToCart(variantId, 1);
      await refresh();
      setShowVariantPopup(false);
      setTimeout(() => setAdding(false), 1500);
    } catch {
      setAdding(false);
    }
  };

  const handleQuickAdd = async () => {
    if (!product.in_stock) return;

    // Always show popup to select variant (fetches variants on open)
    setShowVariantPopup(true);
  };

  const handleQuickView = () => {
    setShowQuickView(true);
    // Fetch product details for the quick view
    api
      .getProduct(product.slug)
      .then((p) => {
        const imgPath = p.images?.[0]?.path || product.image;
        setPopupImage(imgPath);
      })
      .catch(() => {
        setPopupImage(product.image);
      });
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // Don't trigger if clicking on a button or link inside the card
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) {
      return;
    }
    // Show quick view popup instead of navigating
    e.preventDefault();
    handleQuickView();
  };

  const handleVariantSelect = async () => {
    if (!selectedVariantId) return;
    await handleAddVariant(selectedVariantId);
  };

  return (
    <>
      <article className="group relative flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
        <div className="relative aspect-[3/4] overflow-hidden bg-stone-100 sm:aspect-[4/3]">
          <button
            type="button"
            onClick={handleCardClick}
            className="block h-full w-full cursor-pointer"
          >
            {product.image ? (
              <img
                src={product.image.startsWith('http') ? product.image : `/${product.image}`}
                alt={product.name}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.dataset.failed = 'true';
                  e.currentTarget.style.display = 'none';
                  const fb = e.currentTarget.parentElement?.querySelector('[data-img-fallback]');
                  if (fb instanceof HTMLElement) fb.style.display = 'flex';
                }}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            ) : null}
            <div
              data-img-fallback
              className={`absolute inset-0 items-center justify-center text-stone-300 ${product.image ? 'hidden' : 'flex'}`}
              aria-hidden
            >
              <ShoppingBag className="h-12 w-12" />
            </div>
          </button>
        </div>

        {(product.is_new || product.is_featured) && (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
            {product.is_new ? t('product.new') : t('product.featured')}
          </span>
        )}

        <div className="flex flex-1 flex-col gap-1 p-4">
          {product.category && (
            <a
              href={`#/category/${product.category.slug}`}
              className="text-xs font-medium uppercase tracking-wide text-stone-400 transition-colors hover:text-accent"
            >
              {product.category.name}
            </a>
          )}
          <h3 className="text-sm font-semibold leading-snug">
            <a href={`#/product/${product.slug}`} className="transition-colors hover:text-accent">
              {product.name}
            </a>
          </h3>
          {product.short_desc && (
            <p className="line-clamp-2 text-xs text-stone-500">{product.short_desc}</p>
          )}

          <div className="mt-auto flex items-center justify-between pt-3">
            <div className="flex flex-col">
              <span className="text-base font-bold">{priceMkd}</span>
              <span className="text-xs text-stone-500">≈ {priceEur}</span>
            </div>
            {!product.in_stock ? (
              <span className="text-xs font-medium text-stone-400">{t('product.outOfStock')}</span>
            ) : product.variant_id ? (
              <button
                type="button"
                disabled={adding}
                className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-accent hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
                onClick={handleQuickAdd}
              >
                {adding ? t('product.added') : t('product.addToCart')}
              </button>
            ) : (
              <a
                href={`#/product/${product.slug}`}
                className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-accent hover:shadow-md"
              >
                {t('product.viewDetails')}
              </a>
            )}
          </div>
        </div>
      </article>

      {/* Quick view popup — enlarged card with effects */}
      {showQuickView && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md transition-all duration-500 ease-out"
          style={{ animation: 'fadeIn 0.4s ease-out' }}
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowQuickView(false);
          }}
        >
          <div
            ref={popupRef}
            className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl transition-all duration-500 ease-out lg:max-w-5xl"
            style={{ animation: 'zoomIn 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            <div className="grid gap-0 sm:grid-cols-2">
              {/* Product image — wider landscape format */}
              <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                {popupImage || product.image ? (
                  <img
                    src={popupImage ? (popupImage.startsWith('http') ? popupImage : `/${popupImage}`) : product.image ? (product.image.startsWith('http') ? product.image : `/${product.image}`) : undefined}
                    alt={product.name}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-stone-300">
                    <ShoppingBag className="h-20 w-20" />
                  </div>
                )}
                {/* Close button */}
                <button
                  type="button"
                  onClick={() => setShowQuickView(false)}
                  className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-stone-600 shadow-sm transition hover:bg-white hover:text-stone-900"
                  aria-label={t('common.close')}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Product details */}
              <div className="flex flex-col p-6">
                {product.category && (
                  <span className="text-xs font-medium uppercase tracking-wide text-stone-400">
                    {product.category.name}
                  </span>
                )}
                <h2 className="mt-1 text-2xl font-bold text-stone-900">{product.name}</h2>

                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-brand">{priceMkd}</span>
                  <span className="text-sm text-stone-500">≈ {priceEur}</span>
                </div>

                {product.short_desc && (
                  <p className="mt-4 text-sm leading-relaxed text-stone-600">{product.short_desc}</p>
                )}

                {/* Product details section */}
                {product.description && (
                  <div className="mt-4 border-t border-stone-200 pt-4">
                    <p className="text-sm leading-relaxed text-stone-600">{product.description}</p>
                  </div>
                )}

                {/* Material info if available */}
                {product.material && (
                  <div className="mt-4 border-t border-stone-200 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Материјал</p>
                    <p className="mt-1 text-sm text-stone-600">{product.material}</p>
                  </div>
                )}

                {/* Care instructions if available */}
                {product.care_instructions && (
                  <div className="mt-4 border-t border-stone-200 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Одржување</p>
                    <p className="mt-1 text-sm text-stone-600">{product.care_instructions}</p>
                  </div>
                )}

                <div className="mt-auto flex gap-2 pt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickView(false);
                      handleQuickAdd();
                    }}
                    disabled={!product.in_stock || adding}
                    className="flex-1 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-accent hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {adding ? (
                      <>
                        <Check className="mr-2 inline h-4 w-4" />
                        {t('product.added')}
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="mr-2 inline h-4 w-4" />
                        {t('product.addToCart')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Variant selection popup — mini product card */}
      {showVariantPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm transition-all duration-500 ease-out"
          style={{ animation: 'fadeIn 0.4s ease-out' }}
          role="dialog"
          aria-modal="true"
          aria-label={t('product.selectVariant')}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowVariantPopup(false);
          }}
        >
          <div
            ref={popupRef}
            className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl transition-all duration-500 ease-out md:max-w-3xl"
            style={{ animation: 'zoomIn 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            {/* Product image header — wider format */}
            <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
              {popupImage || product.image ? (
                <img
                  src={popupImage ? (popupImage.startsWith('http') ? popupImage : `/${popupImage}`) : product.image ? (product.image.startsWith('http') ? product.image : `/${product.image}`) : undefined}
                  alt={product.name}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-stone-300">
                  <ShoppingBag className="h-16 w-16" />
                </div>
              )}
              {/* Close button overlay */}
              <button
                type="button"
                onClick={() => setShowVariantPopup(false)}
                className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-stone-600 shadow-sm transition hover:bg-white hover:text-stone-900"
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
              {(product.is_new || product.is_featured) && (
                <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                  {product.is_new ? t('product.new') : t('product.featured')}
                </span>
              )}
            </div>

            <div className="p-5">
              {/* Product name + price */}
              <h2 className="text-lg font-bold text-stone-900">{product.name}</h2>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-bold text-brand">
                  {formatMoneyFromEur(product.price_minor, lang === 'mk' ? 'mk-MK' : 'en-GB')}
                </span>
                <span className="text-sm text-stone-500">
                  ≈ {formatMoney(product.price_minor, 'EUR', lang === 'mk' ? 'mk-MK' : 'en-GB')}
                </span>
              </div>

              {/* Variants */}
              {loadingVariants ? (
                <div className="mt-6 py-6 text-center text-sm text-stone-500">
                  {t('common.loading')}
                </div>
              ) : variants.length === 0 ? (
                <div className="mt-6 py-6 text-center text-sm text-stone-500">
                  {t('product.outOfStock')}
                </div>
              ) : (
                <>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-stone-500">
                    {t('product.selectVariant')}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {variants.map((variant) => {
                      const selected = selectedVariantId === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          aria-pressed={selected}
                          className={`rounded-xl border-2 px-3 py-2.5 text-left text-sm transition-all ${
                            selected
                              ? 'border-brand bg-brand text-white shadow-md'
                              : 'border-stone-200 text-stone-700 hover:border-stone-400'
                          }`}
                        >
                          <span className="block font-semibold leading-tight">{variant.name}</span>
                          <span
                            className={`mt-0.5 block text-xs ${
                              selected ? 'text-white/80' : 'text-stone-500'
                            }`}
                          >
                            {formatMoneyFromEur(variant.price_minor, lang === 'mk' ? 'mk-MK' : 'en-GB')}
                          </span>
                          {variant.stock > 0 && variant.stock <= 5 && (
                            <span
                              className={`mt-0.5 block text-[11px] ${
                                selected ? 'text-amber-200' : 'text-amber-600'
                              }`}
                            >
                              {t('product.lowStock', { count: variant.stock })}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Add to cart */}
                  <button
                    type="button"
                    disabled={!selectedVariantId || adding}
                    onClick={handleVariantSelect}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {adding ? (
                      <>
                        <Check className="h-4 w-4" />
                        {t('product.added')}
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" />
                        {t('product.addToCart')}
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
