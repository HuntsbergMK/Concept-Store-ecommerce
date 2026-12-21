import { useEffect, useRef } from 'react';
import { X, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useI18n } from '../i18n';
import { useCart } from '../context/cart';
import { formatMoney, clampQty } from '../utils/format';
import { navigate } from '../router';

export function CartDrawer() {
  const { t, lang } = useI18n();
  const { cart, drawerOpen, closeDrawer, setQty, remove } = useCart();
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    drawerRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  const locale = lang === 'mk' ? 'mk-MK' : 'en-GB';

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t('cart.title')}>
      <div
        className="absolute inset-0 bg-black/40"
        onClick={closeDrawer}
        aria-hidden
      />
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-stone-200 p-4">
          <h2 className="text-lg font-bold">
            {t('cart.title')}
            {cart.item_count > 0 && (
              <span className="ml-2 text-sm font-normal text-stone-500">({cart.item_count})</span>
            )}
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            className="rounded p-2 hover:bg-stone-100"
            aria-label={t('nav.close')}
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag className="h-12 w-12 text-stone-300" aria-hidden />
            <p className="font-medium">{t('cart.empty')}</p>
            <button
              type="button"
              onClick={() => {
                closeDrawer();
                navigate('category/');
              }}
              className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent"
            >
              {t('cart.emptyCta')}
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-stone-100 overflow-y-auto p-4" role="list">
              {cart.items.map((item) => (
                <li key={item.variant_id} className="flex gap-3 py-4">
                  <div className="flex-1">
                    <a
                      href={`#/product/${item.slug}`}
                      className="text-sm font-semibold hover:text-accent"
                      onClick={closeDrawer}
                    >
                      {item.product_name}
                    </a>
                    <p className="text-xs text-stone-500">
                      {item.variant_name} · {item.sku}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        className="rounded border border-stone-300 p-1 hover:bg-stone-100 disabled:opacity-40"
                        aria-label={`${t('product.qty')} −1`}
                        disabled={item.qty <= 1}
                        onClick={() => void setQty(item.variant_id, item.qty - 1)}
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="w-8 text-center text-sm font-medium" aria-label={t('product.qty')}>
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        className="rounded border border-stone-300 p-1 hover:bg-stone-100 disabled:opacity-40"
                        aria-label={`${t('product.qty')} +1`}
                        disabled={item.qty >= item.stock}
                        onClick={() => void setQty(item.variant_id, clampQty(item.qty + 1, item.stock))}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        className="ml-2 rounded p-1 text-stone-400 hover:text-red-600"
                        aria-label={`${t('cart.remove')} ${item.product_name}`}
                        onClick={() => void remove(item.variant_id)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </div>
                  <span className="text-sm font-bold">{formatMoney(item.line_total_minor, 'EUR', locale)}</span>
                </li>
              ))}
            </ul>

            <div className="border-t border-stone-200 p-4">
              <div className="flex items-center justify-between text-sm">
                <span>{t('cart.subtotal')}</span>
                <span className="font-bold">{formatMoney(cart.subtotal_minor, 'EUR', locale)}</span>
              </div>
              {cart.promo && (
                <div className="mt-1 flex items-center justify-between text-sm text-green-700">
                  <span>
                    {t('cart.discount')} · {cart.promo.code}
                  </span>
                  <span>−{formatMoney(cart.promo.discount_minor, 'EUR', locale)}</span>
                </div>
              )}
              <p className="mt-1 text-xs text-stone-400">{t('cart.shippingCalculated')}</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    navigate('cart');
                  }}
                  className="flex-1 rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold hover:bg-stone-100"
                >
                  {t('cart.title')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    navigate('checkout');
                  }}
                  className="flex-1 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent"
                >
                  {t('cart.checkout')}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}