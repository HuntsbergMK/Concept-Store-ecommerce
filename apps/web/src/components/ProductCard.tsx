import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useI18n } from '../i18n';
import { formatMoney } from '../utils/format';
import { navigate } from '../router';
import type { ProductSummary } from '../types';

export function ProductCard({ product }: { product: ProductSummary }) {
  const { t, lang } = useI18n();
  const [adding, setAdding] = useState(false);

  // Summaries don't carry variant ids; navigate to the product page to pick one.
  const quickAddDisabled = true;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition-shadow hover:shadow-lg">
      <a href={`#/product/${product.slug}`} className="block aspect-square overflow-hidden bg-stone-100">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-stone-300">
            <ShoppingBag className="h-12 w-12" aria-hidden />
          </div>
        )}
      </a>

      {(product.is_new || product.is_featured) && (
        <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
          {product.is_new ? t('product.new') : t('product.featured')}
        </span>
      )}

      <div className="flex flex-1 flex-col gap-1 p-4">
        {product.category && (
          <a
            href={`#/category/${product.category.slug}`}
            className="text-xs font-medium uppercase tracking-wide text-stone-400 hover:text-accent"
          >
            {product.category.name}
          </a>
        )}
        <h3 className="text-sm font-semibold leading-snug">
          <a href={`#/product/${product.slug}`} className="hover:text-accent">
            {product.name}
          </a>
        </h3>
        {product.short_desc && (
          <p className="line-clamp-2 text-xs text-stone-500">{product.short_desc}</p>
        )}

        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-base font-bold">{formatMoney(product.price_minor, 'EUR', lang === 'mk' ? 'mk-MK' : 'en-GB')}</span>
          {!product.in_stock ? (
            <span className="text-xs font-medium text-stone-400">{t('product.outOfStock')}</span>
          ) : (
            <button
              type="button"
              disabled={quickAddDisabled || adding}
              title={t('product.selectVariant')}
              className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => {
                setAdding(true);
                // No variant on summary — go to detail page.
                navigate(`product/${product.slug}`);
              }}
            >
              {adding ? t('product.added') : t('product.addToCart')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}