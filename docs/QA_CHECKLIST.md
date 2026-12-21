# QA Verification Checklist — Concept Store

Run before every deploy. Each item has a concrete verification command or manual step.
Status: ☐ pending / ☑ verified. Record results in `qa-report-<date>.md` (gitignored).

## A. Stock race condition (concurrency)

1. Seed a variant with `stock = 5`.
2. Fire 10 concurrent POST /api/orders requests for 2 units each (only 2 can succeed).
3. Expected: exactly 2 orders created, `product_variants.stock = 1`, no negative stock.
   Implementation guarantee: `SELECT ... FOR UPDATE` inside the order transaction
   (api/src/Services/OrderService.php).
4. Verify: `SELECT stock FROM product_variants WHERE id = <id>;` — never < 0.

## B. Invalid upload test

1. Admin → upload a `.php` file disguised as `image.jpg` (MIME text/plain).
2. Expected: HTTP 4xx, file NOT written to `public_html/uploads/`.
3. Also test: 6 MB image (over UPLOAD_MAX_BYTES) → rejected; `.webp` valid → accepted.
4. Verify no PHP files exist under uploads/: `find public_html/uploads -name '*.php'`.

## C. Webhook signature check

1. POST /api/webhooks/payment with a valid HMAC (header `X-Signature`, sha256 of raw
   body using WEBHOOK_SECRET) → 200, order payment_status flips to paid.
2. Same POST with a wrong/garbage signature → 401, order unchanged.
3. Same POST with valid signature but unknown payment_id → 404, no side effects.

## D. Build & link check

1. `cd apps/web && npm ci && npx tsc --noEmit` → 0 errors.
2. `npm run build` → dist/ produced, no missing assets.
3. `npx serve dist` (or `php -S`) → all SPA routes resolve via history fallback;
   no 404s on /products/<slug>, /cart, /checkout, /admin.
4. No broken internal links: crawl `/api/products` JSON, fetch every `image_url` and
   `slug` route → 200.

## E. cPanel public_html smoke test (after deploy)

1. `https://<domain>/api/health` → `{"status":"ok"}`.
2. `https://<domain>/api/.env` → 403 (blocked).
3. Home → product → variants → add to cart → checkout (COD) → confirmation page.
4. Admin login → product CRUD → image upload → order status transition.
5. `php -l` every file in api/src (or at least the changed ones):
   `for f in $(find api -name '*.php'); do php -l "$f" || exit 1; done`
6. Permissions: uploads/ + storage/ writable; api/src read-only.

## F. Security spot checks

1. CSRF: POST without `X-CSRF-Token` on any state-changing endpoint → 419.
2. SQLi probe: `' OR 1=1 --` in login/search fields → no error, no data leak.
3. XSS: product description with `<script>` tag rendered escaped on storefront.
4. Rate limit: 11th login attempt within 60s from same IP → 429.
5. Money rule: cart totals in integer minor units; order totals DECIMAL(12,2);
   `total == sum(line_total)` and `subtotal - discount + shipping == total`.

## G. Idempotency

1. POST /api/orders twice with the same `Idempotency-Key` → same order_ref, one row.
2. Double-submit on checkout (fast double click) → only one order created.