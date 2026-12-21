# API Contract — Concept Store E-Commerce

Base URL: `/api` (e.g. `http://127.0.0.1:8080/api`)

All responses are JSON. Success responses wrap data in `{ok: true, data: {...}}`.
Error responses use `{ok: false, error: {code, message, context}}`.

## Authentication

### Public endpoints
- `GET /api/health` — Health check
- `GET /api/products` — List products (query: `category`, `search`, `sort`, `page`, `limit`)
- `GET /api/products/{slug}` — Product detail by slug
- `GET /api/categories` — List categories
- `GET /api/cart` — Get cart (requires CSRF token for write operations)
- `POST /api/cart` — Add item to cart (body: `{variant_id, qty}`, requires `X-CSRF-Token` header)
- `PATCH /api/cart` — Update item quantity (body: `{variant_id, qty}`, requires `X-CSRF-Token` header)
- `DELETE /api/cart/{variant_id}` — Remove item (requires `X-CSRF-Token` header)
- `POST /api/orders` — Create order (body: customer + shipping + payment info, requires `X-CSRF-Token` header)
- `POST /api/auth/login` — Admin login (body: `{email, password}`)
- `POST /api/webhooks/{driver}` — Payment webhooks (driver: `cod`, `sandbox`)

### Protected endpoints (require admin session + `X-CSRF-Token`)
- `GET /api/admin/products` — List all products (admin)
- `POST /api/admin/products` — Create product (admin)
- `PUT /api/admin/products/{id}` — Update product (admin)
- `DELETE /api/admin/products/{id}` — Delete product (admin)
- `GET /api/admin/orders` — List orders (admin)
- `GET /api/admin/orders/{id}` — Order detail (admin)
- `PATCH /api/admin/orders/{id}/status` — Update order status (admin)
- `GET /api/admin/categories` — List categories (admin)
- `POST /api/admin/categories` — Create category (admin)
- `PUT /api/admin/categories/{id}` — Update category (admin)
- `DELETE /api/admin/categories/{id}` — Delete category (admin)
- `GET /api/admin/promos` — List promo codes (admin)
- `POST /api/admin/promos` — Create promo code (admin)
- `PUT /api/admin/promos/{id}` — Update promo code (admin)
- `DELETE /api/admin/promos/{id}` — Delete promo code (admin)

## CSRF Protection

All write operations (POST, PATCH, DELETE) require a CSRF token.

**Get token:** Call `GET /api/cart` — the response includes `csrf_token` in `data`.

**Send token:** Include in request headers: `X-CSRF-Token: <token>` OR in request body: `csrf_token: <token>`.

**Token lifecycle:** Token is stored in `$_SESSION['csrf_token']` and persists across requests for the same session.

## Cart Operations

### Get cart
```
GET /api/cart
```

Response:
```json
{
  "ok": true,
  "data": {
    "items": [
      {
        "variant_id": 1,
        "product_id": 1,
        "product_name": "Product Name",
        "slug": "product-slug",
        "variant_name": "Variant Name",
        "sku": "SKU-123",
        "price_minor": 5000,
        "stock": 10,
        "qty": 2,
        "line_total_minor": 10000
      }
    ],
    "item_count": 2,
    "line_count": 1,
    "subtotal_minor": 10000,
    "currency": "EUR",
    "csrf_token": "abc123..."
  }
}
```

### Add to cart
```
POST /api/cart
X-CSRF-Token: <token>
Content-Type: application/json

{
  "variant_id": 1,
  "qty": 2
}
```

Response: `201 Created` with updated cart summary.

### Update quantity
```
PATCH /api/cart
X-CSRF-Token: <token>
Content-Type: application/json

{
  "variant_id": 1,
  "qty": 3
}
```

Response: `200 OK` with updated cart summary.

### Remove item
```
DELETE /api/cart/1
X-CSRF-Token: <token>
```

Response: `200 OK` with updated cart summary.

## Order Creation

```
POST /api/orders
X-CSRF-Token: <token>
Content-Type: application/json

{
  "customer": {
    "email": "customer@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "phone": "+38912345678"
  },
  "shipping": {
    "address": "123 Main St",
    "city": "Skopje",
    "postal_code": "1000",
    "country": "MK",
    "zone_id": 1
  },
  "payment_method": "cod",
  "promo_code": "SAVE10"
}
```

Response: `201 Created` with order details including `order_number`, `status`, `total_minor`.

## Error Codes

- `400 bad_request` — Invalid input
- `401 unauthorized` — Missing or invalid auth token
- `403 forbidden` — Insufficient permissions
- `404 not_found` — Resource not found
- `409 conflict` — Out of stock, duplicate, or invalid promo code
- `419 csrf_invalid` — CSRF token missing or invalid
- `422 invalid_quantity` — Quantity out of range
- `429 rate_limited` — Too many requests
- `500 internal_error` — Server error

## Money Format

All prices are in **minor units** (cents) as integers. Example: `5000` = 50.00 EUR.

## Notes

- Cart is **database-backed** (not `$_SESSION`) — survives session restarts, works across multiple PHP workers.
- Admin auth uses an **opaque session token** (sha256 at rest, 4h TTL) plus a CSRF token on every write.
- Payment gateway-agnostic: `cod` (cash on delivery) and `sandbox` (mock adapter) are implemented.
- All endpoints are rate-limited (10 requests/60s per IP for auth/checkout).
