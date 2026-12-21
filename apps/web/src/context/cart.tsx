// Cart state shared across pages via React context (no external state library).
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import * as api from '../services/api';
import type { Cart } from '../types';

const EMPTY_CART: Cart = {
  items: [],
  item_count: 0,
  line_count: 0,
  subtotal_minor: 0,
  currency: 'EUR',
  total_minor: 0,
  promo: null,
  csrf_token: '',
};

interface CartContextValue {
  cart: Cart;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  add: (variantId: number, qty: number) => Promise<void>;
  setQty: (variantId: number, qty: number) => Promise<void>;
  remove: (variantId: number) => Promise<void>;
  clearError: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextValue>({
  cart: EMPTY_CART,
  loading: true,
  error: null,
  refresh: async () => undefined,
  add: async () => undefined,
  setQty: async () => undefined,
  remove: async () => undefined,
  clearError: () => undefined,
  drawerOpen: false,
  openDrawer: () => undefined,
  closeDrawer: () => undefined,
});

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getCart();
      setCart(data);
      setError(null);
    } catch {
      setError('cart_error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(async (variantId: number, qty: number) => {
    const data = await api.addToCart(variantId, qty);
    setCart(data);
    setDrawerOpen(true);
  }, []);

  const setQty = useCallback(async (variantId: number, qty: number) => {
    const data = await api.setCartQty(variantId, qty);
    setCart(data);
  }, []);

  const remove = useCallback(async (variantId: number) => {
    const data = await api.removeFromCart(variantId);
    setCart(data);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        error,
        refresh,
        add,
        setQty,
        remove,
        clearError,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  return useContext(CartContext);
}