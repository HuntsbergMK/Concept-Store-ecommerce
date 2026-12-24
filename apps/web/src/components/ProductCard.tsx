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
  const [showPopup, setShowPopup] = useState(false);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [popupImage, setPopupImage] = useState<string | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const priceMkd = formatMoneyFromEur(product.price_minor, lang === 'mk' ? 'mk-MK' : 'en-GB');
  const priceEur = formatMoney(product.price_minor, 'EUR', lang === 'mk' ? 'mk-MK' : 'en-GB');

  // Close popup when clicking outside
  useEffect(() => {
    if (!showPopup) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setShowPopup(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showPopup]);

  // Fetch variants when the popup opens (single popup: info + variants + add to cart)
  useEffect(() => {
    if (!showPopup) return;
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
        // Fetch failed — keep summary data; add-to-cart fallback handled below
      })
      .finally(() => setLoadingVariants(false));
  }, [showPopup, product.slug, product.image]);

  const handleAddVariant = async (variantId: number) => {
    setAdding(true);
    try {
      await api.addToCart(variantId, 1);
      await refresh();
      setShowPopup(false);
      setTimeout(() => setAdding(false), 1500);
    } catch {
      setAdding(false);
    }
  };

  const handleVariantSelect = async () => {
    if (!selectedVariantId) return;
    await handleAddVariant(selectedVariantId);
  };

  // Whole-card click opens the unified popup
  const handleCardClick = () => {
    setShowPopup(true);
  };

  return (
    <>
      <article
        className="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button') || target.closest('a')) return;
          handleCardClick();
        }}
      >
        <div className="relative aspect-[3/4] overflow-hidden bg-stone-100 sm:aspect-[4/3]">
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
        </div>

        {(product.is_new || product.is_featured) && (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
            {product.is_new ? t('product.new') : t('product.featured')}
          </span>
        )}

        <div className="flex flex-1 flex-col gap-1 p-4">
          {product.category && (
            <span className="text-xs font-medium uppercase tracking-wide text-stone-400">
              {product.category.name}
            </span>
          )}
          <h3 className="text-sm font-semibold leading-snug">
            {product.name}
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
            ) : (
              <button
                type="button"
                disabled={adding}
                className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-accent hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCardClick();
                }}
              >
                {adding ? t('product.added') : t('product.addToCart')}
              </button>
            )}
          </div>
        </div>
      </article>

      {/* Unified product popup — info + variants + add to cart, landscape ~1.6:1 */}
      {showPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm transition-all duration-500 ease-out"
          style={{ animation: 'fadeIn 0.4s ease-out' }}
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPopup(false);
          }}
        >
          <div
            ref={popupRef}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl transition-all duration-500 ease-out sm:h-[560px] sm:max-h-[90vh] sm:flex-row"
            style={{ animation: 'zoomIn 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            {/* Left: product image — fills the height, ~58% of the popup width */}
            <div className="relative min-h-56 shrink-0 overflow-hidden bg-stone-100 sm:h-auto sm:w-[58%]">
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
                onClick={() => setShowPopup(false)}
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

            {/* Right: details + variants + add to cart — scrollable if needed */}
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-5">
              {product.category && (
                <span className="text-xs font-medium uppercase tracking-wide text-stone-400">
                  {product.category.name}
                </span>
              )}
              <h2 className="text-lg font-bold text-stone-900">{product.name}</h2>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-bold text-brand">{priceMkd}</span>
                <span className="text-sm text-stone-500">≈ {priceEur}</span>
              </div>

              {product.short_desc && (
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{product.short_desc}</p>
              )}

              {/* Variants */}
              {loadingVariants ? (
                <div className="mt-4 py-4 text-center text-sm text-stone-500">
                  {t('common.loading')}
                </div>
              ) : variants.length > 0 ? (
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
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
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
              ) : (
                <div className="mt-4 py-4 text-center text-sm text-stone-500">
                  {t('product.outOfStock')}
                </div>
              )}

              {/* Fallback: no active variants but summary has a default variant in stock */}
              {!loadingVariants && variants.length === 0 && product.variant_id && product.in_stock && (
                <button
                  type="button"
                  disabled={adding}
                  onClick={() => handleAddVariant(product.variant_id!)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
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
              )}

              {/* Extra details — scrollable so the popup keeps the same overall size */}
              {(product.description || product.material || product.care_instructions) && (
                <div className="mt-3 max-h-40 space-y-3 overflow-y-auto border-t border-stone-200 pt-3">
                  {product.description && (
                    <p className="text-sm leading-relaxed text-stone-600">{product.description}</p>
                  )}
                  {product.material && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Материјал</p>
                      <p className="mt-1 text-sm text-stone-600">{product.material}</p>
                    </div>
                  )}
                  {product.care_instructions && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Одржување</p>
                      <p className="mt-1 text-sm text-stone-600">{product.care_instructions}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
