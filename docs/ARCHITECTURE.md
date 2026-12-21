# Concept Store E-Commerce — Architecture & Delta Plan

Target: MK-Host cPanel shared hosting (Apache + PHP 8.x + MySQL). No Node on the
server, no Composer, no Firebase/serverless. React SPA static build + plain PHP JSON API.

## Stack decision (reused vs new)

| Concern | Prior MKhost builds | This project | Delta |
|---|---|---|---|
| Frontend | PHP templates (mkhost-ecommerce) or React SPA (EuroKlima) | React 19 + Vite 6 + TS + Tailwind v4, static `dist/` | New combination: SPA build shipped into `public_html` alongside the PHP API |
| Routing | PHP front controller `index.php` + Router class | Same Router pattern, but API-first: `/api/*` dispatched by PHP; all other paths fall through to `index.html` (SPA) | `.htaccess` split: `/api` rewrite vs SPA fallback |
| Backend | PHP 8 clean MVC, one symbol per file, PSR-4 autoloader | Identical layout under `api/src/` (App\ → src/) | Reused verbatim |
| DB | MySQL 8 / InnoDB / utf8mb4, PDO prepared statements | Same; schema extended for variants/stock/promo/webhooks | Reused + extended |
| Auth | Opaque session token, sha256 at rest, 4h TTL, CSRF on every POST | Same pattern; admin RBAC via `users.role` | Reused |
| Cart | PHP-session cart, capped at stock | Same; checkout re-validates stock inside a transaction with `SELECT ... FOR UPDATE` | Hardened for overselling |
| Payments | `PaymentGateway` interface + factory, COD functional | Same interface, extended: `intent`/`capture`/`refund` + signed webhook endpoint + sandbox mock adapter | New: webhook layer, idempotency keys |
| Uploads | `finfo` MIME sniff, size cap, generated filenames | Same, plus extension whitelist and `uploads/` PHP-execution block | Reused + hardened |
| Deploy | FTP deploy action (EuroKlima) / manual copy | GitHub Actions: build web, upload `dist/` + `api/` to cPanel via FTP/SFTP secrets | Reused pattern |
| Money | Cart in minor units (int), orders DECIMAL(12,2) | Same rule | Reused |

## New for e-commerce (not in prior projects)

1. **Stock race protection** — `OrderService::placeFromCart()` wraps order creation in
   a transaction; every line re-reads `product_variants` with `SELECT ... FOR UPDATE`
   and rejects (rolls back) when `stock < qty`. No overselling under concurrency.
2. **Idempotent order creation** — client sends `Idempotency-Key`; `orders.idempotency_key`
   UNIQUE column makes a retried POST return the original order instead of duplicating.
3. **Gateway-agnostic payment layer** — `PaymentGateway` interface (`createIntent`,
   `captureIntent`, `refund`, `verifyWebhook`) + `PaymentGatewayFactory` driven by
   `PAYMENT_DRIVERS` env. Shipped adapters: `cod` (always on) and `sandbox`
   (mock, deterministic, for local/E2E). A regional processor is added by writing one
   class implementing the interface — checkout never changes.
4. **Signed webhooks** — `POST /api/webhooks/{driver}` verifies an HMAC signature
   (raw body + `X-Signature`, driver secret), maps event → order status transition,
   and is idempotent (replayed events are no-ops).
5. **Promo codes** — `promo_codes` table (percent/fixed, min subtotal, usage cap,
   active window), applied server-side at checkout; discount snapshotted on the order.
6. **Transactional email** — `Mailer` via PHP `mail()`/SMTP (MK-Host default SMTP),
   order confirmation + status-update templates, sent after commit (failures logged,
   never fail the checkout).
7. **Rate limiting** — file-backed counter per IP+endpoint on auth, checkout, contact
   (no Redis on shared hosting).
8. **Bilingual storefront** — `mk`/`en` dictionaries shipped in the SPA bundle;
   `APP_LOCALE` default `mk`, switcher in header, per-product localized fields.

## Repository layout

```
Concept-Store-ecommerce/
├── apps/web/                  # React 19 + Vite 6 + TS + Tailwind v4 (build → dist/)
│   ├── src/api/               # fetch client, endpoints, snake/camel boundary
│   ├── src/components/        # storefront + admin UI
│   ├── src/i18n/              # mk/en dictionaries
│   ├── src/store/             # cart/session context
│   └── vite.config.ts         # dev proxy /api → php -S 127.0.0.1:8080
├── api/                       # PHP 8 JSON API (front controller: api/public/index.php)
│   ├── src/                   # App\ PSR-4: Core/ Controllers/ Services/ Models/
│   ├── database/              # schema.sql + seed.sql
│   ├── public/                # front controller + uploads root (served via /uploads rewrite)
│   ├── storage/               # sessions, cache, logs (gitignored contents)
│   ├── .htaccess              # /api/* → index.php; deny app dirs; SPA fallback
│   └── router.php             # dev-server mirror of .htaccess
├── deploy/                    # cPanel notes, .env templates, FTP deploy script
├── docs/                      # this file, API_CONTRACT.md, SECURITY_CHECKLIST.md, QA_CHECKLIST.md
└── .github/workflows/deploy-mkhost.yml
```

## Money rule (carried over)

Cart/variant prices are integer MINOR units in the API; orders store DECIMAL(12,2)
MAIN units. Divide by 100 on every order write, never multiply floats.

## Assumptions

- MK-Host provides PHP 8.2+ with `pdo_mysql`, `mbstring`, `openssl`, `intl`, `fileinfo`,
  `gd` (for WebP resize guidance) — standard on their shared plans; verify before deploy.
- Outbound SMTP works from PHP on MK-Host (their default mail relay); `MAIL_*` env keys
  configure sender; no external mail API needed.
- No Redis/Memcached/Composer on the host — everything is file/MySQL backed.
- Payment processor: none wired yet; `sandbox` adapter is the integration test double.
  Regional gateway = one new class + env keys, zero checkout changes.
- cPanel docroot is `public_html/`; the workflow uploads the web build there and the
  `api/` tree beside it (or into a subdomain docroot — see deploy/README.md).