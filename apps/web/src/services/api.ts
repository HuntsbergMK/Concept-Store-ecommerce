// API client. All responses: {ok: true, data} or {ok: false, error}.
// CSRF token is fetched from GET /api/cart and sent as X-CSRF-Token header
// on every state-changing request. Cart is database-backed server-side.

import type {
  ApiError,
  Brand,
  Cart,
  Category,
  Look,
  Order,
  OrderResponse,
  Product,
  ProductList,
  ProductSummary,
  User,
} from '../types';

export type { Order, OrderItem, OrderStatus, PaymentStatus, Promo, User, FacetCounts } from '../types';

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

export class ApiRequestError extends Error {
  code: string;
  status: number;
  context?: Record<string, unknown>;

  constructor(status: number, err: ApiError) {
    super(err.message || err.code || 'Закачување не успеа.');
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = err.code;
    this.context = err.context;
  }
}

interface Envelope<T> {
  ok: boolean;
  data?: T;
  error?: ApiError;
}

let csrfToken: string | null = null;

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  opts?: { retryOnCsrf?: boolean },
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  const needsCsrf = method !== 'GET';
  if (needsCsrf && csrfToken) headers['X-CSRF-Token'] = csrfToken;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError(0, { code: 'network_error', message: 'Нема врска со серверот.' });
  }

  let parsed: Envelope<T> | null = null;
  try {
    parsed = (await res.json()) as Envelope<T>;
  } catch {
    parsed = null;
  }

  if (res.ok && parsed?.ok === true && parsed.data !== undefined) {
    // Capture CSRF token whenever the server hands it to us (GET /api/cart).
    const data = parsed.data as unknown as Record<string, unknown>;
    if (typeof data.csrf_token === 'string') csrfToken = data.csrf_token;
    return parsed.data;
  }

  const err: ApiError = parsed?.error ?? {
    code: res.status === 404 ? 'not_found' : 'request_failed',
    message: `Грешка ${res.status}`,
  };

  // 419 = CSRF missing/stale: refresh token from cart endpoint and retry once.
  if (res.status === 419 && needsCsrf && (opts?.retryOnCsrf ?? true)) {
    try {
      await getCart();
      return request<T>(method, path, body, { retryOnCsrf: false });
    } catch {
      /* fall through to error */
    }
  }

  throw new ApiRequestError(res.status, err);
}

// ---- Storefront ----

export function getProducts(params: {
  q?: string;
  category?: number | null;
  collection_id?: number | null;
  look_id?: number | null;
  new?: number | 0 | 1;
  page?: number;
  per_page?: number;
}): Promise<ProductList> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.category) qs.set('category', String(params.category));
  if (params.collection_id) qs.set('collection_id', String(params.collection_id));
  if (params.look_id) qs.set('look_id', String(params.look_id));
  if (params.new) qs.set('new', '1');
  qs.set('page', String(params.page ?? 1));
  qs.set('per_page', String(params.per_page ?? 24));
  return request<ProductList>('GET', `/products?${qs.toString()}`);
}

export function getProduct(slug: string): Promise<Product> {
  return request<Product>('GET', `/products/slug/${slug}`);
}

export function getCategories(): Promise<Category[]> {
  return request<Category[]>('GET', '/categories');
}

export function getCollections(): Promise<{ collections: AdminCollection[] }> {
  return request<{ collections: AdminCollection[] }>('GET', '/collections');
}

/** Active looks only (storefront lookbook). */
export async function getLookbook(): Promise<Look[]> {
  const res = await request<{ looks: Look[] }>('GET', '/lookbook');
  return res.looks ?? [];
}

/** Look detail + its products (GET /api/lookbook/{slug}). */
export function getLook(slug: string): Promise<{ look: Look; products: ProductSummary[] }> {
  return request<{ look: Look; products: ProductSummary[] }>(
    'GET',
    `/lookbook/${encodeURIComponent(slug)}`,
  );
}

/** Active brands only (storefront brands page). */
export async function getBrands(): Promise<Brand[]> {
  const res = await request<{ brands: Brand[] }>('GET', '/brands');
  return res.brands ?? [];
}

// ---- Cart ----

export function getCart(): Promise<Cart> {
  return request<Cart>('GET', '/cart');
}

export function addToCart(variantId: number, qty: number): Promise<Cart> {
  return request<Cart>('POST', '/cart', { variant_id: variantId, qty });
}

export function setCartQty(variantId: number, qty: number): Promise<Cart> {
  return request<Cart>('PATCH', '/cart', { variant_id: variantId, qty });
}

export function removeFromCart(variantId: number): Promise<Cart> {
  return request<Cart>('DELETE', `/cart/${variantId}`);
}

export function applyPromo(code: string): Promise<Cart> {
  return request<Cart>('POST', '/cart/promo', { code });
}

export function clearPromo(): Promise<Cart> {
  return request<Cart>('DELETE', '/cart/promo');
}

// ---- Orders ----

export interface OrderPayload {
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  postal_code: string;
  country: string;
  country_code?: string;
  notes?: string;
  payment_method: 'cod' | 'sandbox';
  promo_code?: string;
}

/**
 * Order lookup for guests: the API requires either a logged-in staff/user
 * session OR ?email= matching the order's customer email. After checkout the
 * browser session already belongs to the customer, so no extra param is sent;
 * pass email explicitly when re-opening an order link in a different session.
 */
export function getOrder(id: string, email?: string): Promise<Order> {
  const query = email ? `?email=${encodeURIComponent(email)}` : '';
  return request<Order>('GET', `/orders/${encodeURIComponent(id)}${query}`);
}

/** Orders placed with this email (guest order lookup). */
export function getOrdersByEmail(email: string): Promise<{ orders: Order[] }> {
  return request<{ orders: Order[] }>('GET', `/orders?email=${encodeURIComponent(email)}`);
}

export function placeOrder(payload: OrderPayload): Promise<OrderResponse> {
  return request<OrderResponse>('POST', '/orders', payload);
}

// ---- Auth (admin staff) ----

export function login(email: string, password: string): Promise<{ user: User; csrf_token: string }> {
  return request<{ user: User; csrf_token: string }>('POST', '/auth/login', { email, password });
}

export function logout(): Promise<void> {
  return request<void>('POST', '/auth/logout');
}

/** Current session user, or null when no staff session exists (API 401s /auth/me). */
export async function getMe(): Promise<User | null> {
  try {
    const res = await request<{ user: User; csrf_token: string }>('GET', '/auth/me');
    return res.user;
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

// ---- Admin ----

export interface AdminVariantPayload {
  id?: number; // present when editing an existing variant
  name: string;
  sku: string;
  price: number; // MINOR units (INTEGER), e.g. 1999 = 19.99
  stock: number;
  is_active?: number;
  attributes?: string | null;
}

export interface AdminProductPayload {
  name: string;
  slug?: string;
  category_id?: number | null;
  sku?: string | null;
  short_description?: string;
  description?: string | null;
  is_active?: number;
  is_featured?: number;
  is_new?: number;
  /** Collection ids to attach (many-to-many product_collections link). */
  collection_ids?: number[];
  /** Look ids to attach (many-to-many look_products link). */
  look_ids?: number[];
  variants: AdminVariantPayload[];
}

/** Product row as returned by the admin list/search endpoints (Product::search). */
export interface AdminProductRow {
  id: number;
  category_id: number | null;
  name: string;
  slug: string;
  sku: string | null;
  short_description: string;
  description: string | null;
  is_active: number;
  is_featured: number;
  is_new: number;
  category_name: string | null;
  category_slug: string | null;
  min_price_minor: number | null;
  total_stock: number | null;
  image_path?: string | null;
  created_at?: string;
  updated_at?: string;
}

/** Full product + variants (GET /admin/products/{id}, POST /admin/products). */
export interface AdminProductDetail extends AdminProductRow {
  /** Collection ids assigned to the product (admin contract). */
  collection_ids?: number[];
  /** Look ids assigned to the product (admin contract). */
  look_ids?: number[];
  variants: Array<{
    id: number;
    name: string;
    sku: string;
    price: number;
    stock: number;
    is_active: number;
    attributes: string | null;
  }>;
}

export interface AdminCategory {
  id: number;
  parent_id: number | null;
  name: string;
  slug: string;
  description: string | null;
  image_path: string | null;
  is_active: number;
  sort_order: number;
  product_count?: number;
}

export interface AdminCollection {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_path: string | null;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
  product_count?: number;
}

export function adminListCollections(): Promise<{ collections: AdminCollection[] }> {
  return request<{ collections: AdminCollection[] }>('GET', '/admin/collections');
}

export function adminCreateCollection(payload: Omit<AdminCollection, 'id' | 'slug' | 'created_at' | 'updated_at'> & { slug?: string }): Promise<{ collection: AdminCollection }> {
  return request<{ collection: AdminCollection }>('POST', '/admin/collections', payload);
}

export function adminUpdateCollection(id: number, payload: Partial<Omit<AdminCollection, 'id' | 'created_at' | 'updated_at'>>): Promise<{ collection: AdminCollection }> {
  return request<{ collection: AdminCollection }>('PUT', `/admin/collections/${id}`, payload);
}

export function adminUploadCollectionImage(id: number, file: File): Promise<{ collection: AdminCollection }> {
  const form = new FormData();
  form.append('image', file);
  return request<{ collection: AdminCollection }>('POST', `/admin/collections/${id}/image`, form);
}

export function adminDeleteCollection(id: number): Promise<{ deleted: true; id: number }> {
  return request<{ deleted: true; id: number }>('DELETE', `/admin/collections/${id}`);
}

export interface AdminLookPayload {
  name: string;
  slug?: string;
  caption?: string | null;
  is_active?: number | boolean;
  sort_order?: number;
}

export function adminListLooks(): Promise<{ looks: Look[] }> {
  return request<{ looks: Look[] }>('GET', '/admin/looks');
}

export function adminCreateLook(payload: AdminLookPayload): Promise<{ look: Look }> {
  return request<{ look: Look }>('POST', '/admin/looks', payload);
}

export function adminUpdateLook(id: number, payload: Partial<AdminLookPayload>): Promise<{ look: Look }> {
  return request<{ look: Look }>('PUT', `/admin/looks/${id}`, payload);
}

export function adminDeleteLook(id: number): Promise<{ deleted: true; id: number }> {
  return request<{ deleted: true; id: number }>('DELETE', `/admin/looks/${id}`);
}

export function adminUploadLookImage(id: number, file: File): Promise<{ look: Look }> {
  const form = new FormData();
  form.append('image', file);
  return request<{ look: Look }>('POST', `/admin/looks/${id}/image`, form);
}

export interface AdminBrandPayload {
  name: string;
  slug?: string;
  description?: string | null;
  is_active?: number | boolean;
  sort_order?: number;
}

export function adminListBrands(): Promise<{ brands: Brand[] }> {
  return request<{ brands: Brand[] }>('GET', '/admin/brands');
}

export function adminCreateBrand(payload: AdminBrandPayload): Promise<{ brand: Brand }> {
  return request<{ brand: Brand }>('POST', '/admin/brands', payload);
}

export function adminUpdateBrand(id: number, payload: Partial<AdminBrandPayload>): Promise<{ brand: Brand }> {
  return request<{ brand: Brand }>('PUT', `/admin/brands/${id}`, payload);
}

export function adminDeleteBrand(id: number): Promise<{ deleted: true; id: number }> {
  return request<{ deleted: true; id: number }>('DELETE', `/admin/brands/${id}`);
}

export function adminUploadBrandImage(id: number, file: File): Promise<{ brand: Brand }> {
  const form = new FormData();
  form.append('image', file);
  return request<{ brand: Brand }>('POST', `/admin/brands/${id}/image`, form);
}

export function adminUploadBrandLogo(id: number, file: File): Promise<{ brand: Brand }> {
  const form = new FormData();
  form.append('image', file);
  return request<{ brand: Brand }>('POST', `/admin/brands/${id}/logo`, form);
}

export interface AdminPromo {
  id: number;
  code: string;
  name: string | null;
  discount_type: 'percent' | 'fixed';
  discount_value: number; // percent: 1..100 | fixed: MINOR units
  min_subtotal_minor: number | null;
  max_uses: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: number;
  created_at?: string;
}

export type AdminOrderStatus =
  | 'new'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'payment_failed';

export function adminListProducts(q?: string, categoryId?: number): Promise<{ items: AdminProductRow[]; total: number }> {
  const qs = new URLSearchParams();
  if (q) qs.set('q', q);
  if (categoryId) qs.set('category', String(categoryId));
  const query = qs.toString();
  return request<{ items: AdminProductRow[]; total: number }>(
    'GET',
    `/admin/products${query ? `?${query}` : ''}`,
  );
}

export function adminGetProduct(id: number): Promise<AdminProductDetail & { images: Array<{ id: number; path: string; alt: string }> }> {
  // The API wraps the payload: {ok: true, data: {product: {...}}}. Unwrap it here so
  // callers receive the flat detail object they expect.
  return request<{ product: AdminProductDetail & { images: Array<{ id: number; path: string; alt: string }> } }>(
    'GET',
    `/admin/products/${id}`,
  ).then((res) => res.product);
}

export function adminCreateProduct(payload: AdminProductPayload): Promise<{ product: AdminProductRow; variants: AdminProductDetail['variants'] }> {
  return request<{ product: AdminProductRow; variants: AdminProductDetail['variants'] }>('POST', '/admin/products', payload);
}

export function adminUpdateProduct(id: number, payload: Partial<AdminProductPayload>): Promise<AdminProductDetail> {
  return request<AdminProductDetail>('PUT', `/admin/products/${id}`, payload);
}

export function adminDeleteProduct(id: number): Promise<{ deleted: true; id: number }> {
  return request<{ deleted: true; id: number }>('DELETE', `/admin/products/${id}`);
}

export function adminUploadProductImages(id: number, files: File[]): Promise<{ images: Array<{ id: number; path: string; alt: string }> }> {
  const form = new FormData();
  files.forEach((f) => form.append('images[]', f));
  return request<{ images: Array<{ id: number; path: string; alt: string }> }>('POST', `/admin/products/${id}/images`, form);
}

export function adminReorderProductImages(id: number, order: number[]): Promise<{ reordered: boolean }> {
  return request<{ reordered: boolean }>('POST', `/admin/products/${id}/images/reorder`, { order });
}

export function adminSetPrimaryImage(id: number, imageId: number): Promise<{ set_primary: boolean; image_id: number }> {
  return request<{ set_primary: boolean; image_id: number }>('POST', `/admin/products/${id}/images/${imageId}/primary`, {});
}

export function adminDeleteImage(imageId: number): Promise<{ deleted: true; id: number }> {
  return request<{ deleted: true; id: number }>('DELETE', `/admin/images/${imageId}`);
}

export function adminListCategories(): Promise<{ categories: AdminCategory[] }> {
  return request<{ categories: AdminCategory[] }>('GET', '/admin/categories');
}

export function adminCreateCategory(payload: Omit<AdminCategory, 'id' | 'slug'> & { slug?: string }): Promise<AdminCategory> {
  return request<AdminCategory>('POST', '/admin/categories', payload);
}

export function adminUpdateCategory(id: number, payload: Partial<Omit<AdminCategory, 'id' | 'slug'>>): Promise<AdminCategory> {
  return request<AdminCategory>('PUT', `/admin/categories/${id}`, payload);
}

export function adminDeleteCategory(id: number): Promise<{ deleted: true; id: number }> {
  return request<{ deleted: true; id: number }>('DELETE', `/admin/categories/${id}`);
}

export function adminListOrders(params?: { status?: AdminOrderStatus; limit?: number }): Promise<{ orders: Order[] }> {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return request<{ orders: Order[] }>('GET', `/admin/orders${query ? `?${query}` : ''}`);
}

export function adminGetOrder(id: number): Promise<Order> {
  return request<Order>('GET', `/admin/orders/${id}`);
}

export function adminUpdateOrderStatus(id: number, status: AdminOrderStatus): Promise<{ ok: true }> {
  return request<{ ok: true }>('PATCH', `/admin/orders/${id}`, { status });
}

export function adminListPromos(): Promise<{ promos: AdminPromo[] }> {
  return request<{ promos: AdminPromo[] }>('GET', '/admin/promos');
}

export function adminCreatePromo(payload: Omit<AdminPromo, 'id' | 'used_count' | 'created_at'>): Promise<AdminPromo> {
  return request<AdminPromo>('POST', '/admin/promos', payload);
}

export function adminUpdatePromo(id: number, payload: Partial<Omit<AdminPromo, 'id'>>): Promise<AdminPromo> {
  return request<AdminPromo>('PUT', `/admin/promos/${id}`, payload);
}

export function adminDeletePromo(id: number): Promise<{ deleted: true; id: number }> {
  return request<{ deleted: true; id: number }>('DELETE', `/admin/promos/${id}`);
}

export type { Look, ProductSummary };
export type { Brand };