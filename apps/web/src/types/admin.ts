// Admin-panel API types. Shapes verified against api/src/Controllers/Admin*Controller.php.

// ---- Products (admin) ----

export interface AdminVariant {
  id: number;
  name: string;
  sku: string;
  price: number; // MINOR units (INTEGER), e.g. 1999 = 19.99
  stock: number;
  is_active: number;
  attributes?: Record<string, unknown> | null;
}

export interface AdminProduct {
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
  created_at?: string;
  updated_at?: string;
  variants?: AdminVariant[];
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
  variants?: Array<{
    name: string;
    sku: string;
    price: number; // MINOR units
    stock: number;
    attributes?: Record<string, unknown> | null;
  }>;
}

// ---- Categories (admin) ----

export interface AdminCategory {
  id: number;
  parent_id: number | null;
  name: string;
  slug: string;
  description: string | null;
  image_path: string | null;
  is_active: number;
  sort_order: number;
}

// ---- Promo codes (admin) ----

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
}

// ---- Orders (admin) ----

export type AdminOrderStatus =
  | 'new'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'payment_failed';

export type AdminPaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface AdminOrderItem {
  id: number;
  order_id: number;
  variant_id: number | null;
  product_name: string;
  variant_name: string;
  sku: string;
  unit_price: string; // DECIMAL(12,2) MAIN units
  qty: number;
  line_total: string;
}

export interface AdminOrder {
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
  subtotal: string; // MAIN units
  discount: string;
  shipping: string;
  total: string;
  currency: string;
  promo_code: string | null;
  payment_method: 'cod' | 'sandbox';
  payment_status: AdminPaymentStatus;
  order_status: AdminOrderStatus;
  tracking_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items?: AdminOrderItem[];
}