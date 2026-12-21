# Security & Payment Integration Checklist — Concept Store

## Security baseline (all layers)

- [ ] HTTPS only on MK-Host; `SESSION_SECURE_COOKIE=true` in production.
- [ ] `.env` blocked at Apache level (root .htaccess + api/.htaccess) AND outside docroot if possible.
- [ ] `APP_DEBUG=false` in production — no stack traces to clients.
- [ ] All SQL through PDO prepared statements — zero string interpolation of user input.
- [ ] CSRF token required on every state-changing request (`X-CSRF-Token` header or `csrf_token` field); 419 on mismatch.
- [ ] Session cookies: HttpOnly, SameSite=Lax, random name from SESSION_NAME.
- [ ] Admin auth: opaque random token, sha256 at rest, TTL bounded; rate-limited login (10/60s/IP).
- [ ] Passwords: `password_hash()` / bcrypt or argon2; never logged.
- [ ] Uploads: MIME sniffed via finfo (not client-supplied), extension whitelist, size cap, regenerated safe filenames, no execution in uploads/ (Apache FilesMatch).
- [ ] Rate limiting on auth, checkout, contact endpoints (in-app counter, no external service).
- [ ] XSS: all user-authored HTML (product descriptions, admin copy) sanitized or escaped at render.
- [ ] Error handling: JSON envelope for API errors; generic 500 message in production.
- [ ] Secrets in GitHub Actions secrets only; `.env.example` documents every key; no credentials in git history.

## Payment integration architecture (gateway-agnostic)

Contract: `api/src/Services/PaymentGateway.php` (interface):
- `name(): string` — gateway id ('cod', 'sandbox', '<processor>')
- `charge(orderRef, amount, currency, meta): array` — must return `['status' => 'pending'|'paid'|'failed', 'payment_id' => ...]`
- `status(paymentId): string`
- `refund(paymentId, amount): bool`

Adapters:
- `CodGateway` — cash on delivery; marks pending, settles on delivery.
- `SandboxGateway` — local mock for E2E tests; never enabled in production (PAYMENT_DRIVERS).
- Regional processor adapter — implement the interface + add to `PaymentGatewayFactory`; checkout flow unchanged.

Webhook layer (`POST /api/webhooks/payment`):
- [ ] Signature verification: HMAC-SHA256 of the raw request body with WEBHOOK_SECRET, constant-time compare.
- [ ] Idempotent handler: replayed webhook with same payment_id does not double-fulfill.
- [ ] Order lookup by payment_id; flip `payment_status` pending→paid; trigger status email once.
- [ ] Unknown payment_id → 404, logged, no side effects.
- [ ] Raw-body signature scheme: do NOT parse-then-reserialize; hash the exact bytes received.

## Mail notifications

- [ ] Order confirmation email on checkout success (PHP mail() or SMTP via MAIL_* keys).
- [ ] Status-change email when admin moves order to paid/shipped/delivered.
- [ ] Mail failures never roll back the order — logged, retried on next admin action.
- [ ] From address on the domain (SPF/DKIM on MK-Host) to avoid spam folders.

## Assumptions about MK-Host PHP extensions

Assumed available on MK-Host shared plans (verify once via phpinfo or a probe script):
`pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd`, `intl`, `json` (built-in 8.x).
If `intl` is missing, locale fallback still works (mk/en dictionaries are PHP arrays, not Intl calls).
No `imagick`, `redis`, `apcu`, or Node required.

## Money-handling rules

1. Cart/variant prices: integer MINOR units (cents) — never floats.
2. Orders tables: DECIMAL(12,2) MAIN units — divide by 100 exactly once, at write time.
3. `subtotal = sum(line_total)`; `total = subtotal - discount + shipping_cost` — verify in admin order view.
4. Currency from CURRENCY env (EUR default); stored per-order for multi-currency safety.

## Pre-deploy gate

Run `docs/QA_CHECKLIST.md` sections A–G. Any ☐ remaining = do not deploy.