// Domain types mirroring the actual API code (api/src/Controllers/*).
// NOTE: docs/API_CONTRACT.md is stale — it describes Bearer auth and a
// different order schema; the running backend uses session cookies +
// X-CSRF-Token and MAIN-unit amounts on order rows (see below).

export interface Promo {
  code: string;
  discount_minor: number;
  label?: string | null;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'staff';
  locale?: string;
}

export interface ProductSummary {
  id: number;
  name: string;
  slug: string;
  sku: string;
  category_id: number | null;
  category: { name: string; slug: string } | null;
  price_minor: number;
  variant_id: number | null;
  is_featured: boolean;
  is_new: boolean;
  /** Collection ids this product belongs to (many-to-many). */
  collections?: number[];
  /** Look ids this product belongs to (many-to-many look_products). */
  looks?: number[];
  in_stock: boolean;
  image: string | null;
  short_desc: string;
  description?: string;
  material?: string;
  care_instructions?: string;
}

export interface ProductVariant {
  id: number;
  name: string;
  sku: string;
  price_minor: number;
  stock: number;
  is_active: boolean;
  attributes: Record<string, string> | null;
}

export interface ProductImage {
  id: number;
  path: string;
  alt: string;
  sort_order: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  category_id: number | null;
  description_html: string;
  min_price_minor: number;
  is_featured: boolean;
  is_new: boolean;
  variants: ProductVariant[];
  images: ProductImage[];
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  is_active?: boolean;
  product_count?: number;
}

export interface CartItem {
  variant_id: number;
  product_id: number;
  product_name: string;
  slug: string;
  variant_name: string;
  sku: string;
  price_minor: number;
  stock: number;
  qty: number;
  line_total_minor: number;
}

export interface CartPromo {
  code: string;
  discount_minor: number;
  label: string;
}

export interface Cart {
  items: CartItem[];
  item_count: number;
  line_count: number;
  subtotal_minor: number;
  currency: string;
  total_minor: number;
  promo: CartPromo | null;
  csrf_token: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  variant_id: number | null; // kept for history; variant may be deleted later
  product_name: string;
  variant_name: string;
  sku: string;
  qty: number;
  unit_price: number; // MAIN units (DECIMAL(12,2) in DB)
  line_total: number; // MAIN units
  created_at?: string;
}

export type OrderStatus =
  | 'new'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'payment_failed';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface Order {
  id: number;
  order_ref: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  postal_code: string;
  country: string;
  country_code: string;
  subtotal: number; // MAIN units
  discount: number; // MAIN units
  shipping: number; // MAIN units
  total: number; // MAIN units
  currency: string;
  payment_method: string;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  tracking_number: string | null;
  promo_code: string | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
  items?: OrderItem[];
}

export interface OrderResponse {
  order: Order;
  /** null for 'cod'; otherwise gateway intent ({id, status, amount_minor, currency, pay_url?}). */
  payment: {
    id?: string;
    status?: string;
    amount_minor?: number;
    currency?: string;
    pay_url?: string;
  } | null;
}

export interface Look {
  id: number;
  name: string;
  slug: string;
  caption?: string | null;
  image_path?: string | null;
  is_active: boolean;
  sort_order: number;
  product_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  logo_path?: string | null;
  image_path?: string | null;
  description?: string | null;
  is_active: number | boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface FacetCounts {
  categories: Array<{ id: number; count: number }>;
  collections: Array<{ id: number; count: number }>;
  looks: Array<{ id: number; count: number }>;
}

export interface ProductList {
  items: ProductSummary[];
  page: number;
  per_page: number;
  total: number;
  pages: number;
  counts?: FacetCounts;
}

export interface ApiError {
  code: string;
  message: string;
  context?: Record<string, unknown>;
}