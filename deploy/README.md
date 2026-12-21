# Deploying the Concept Store to MK-Host cPanel

Shared-hosting layout — no Node, no Composer, no server-side build. The React SPA is
built to static files in CI and uploaded; the PHP API is uploaded as-is and runs on
MK-Host's PHP 8.x.

## 1. Prerequisites

1. **PHP 8.2+** on MK-Host (standard on their shared plans). Required extensions:
   `pdo_mysql`, `mbstring`, `openssl`, `intl`, `fileinfo`, `gd` (gd optional — only
   used for WebP thumbnail guidance).
2. **MySQL 8.0 / MariaDB 10.6+** — create a database + user in cPanel → MySQL Databases
   and grant ALL PRIVILEGES on it.
3. cPanel account with FTP/SFTP credentials (or use the GitHub Actions secrets route below).

## 2. Target layout on the server

```
public_html/
├── index.html          <- built SPA (apps/web/dist)
├── assets/             <- built JS/CSS (from apps/web/dist/assets)
├── .htaccess           <- deploy/htaccess-public_html.template
└── api/
    ├── public/
    │   ├── index.php   <- front controller (the ONLY PHP entry point)
    │   └── uploads/    <- product media (writable by PHP user)
    ├── src/            <- PHP app (PSR-4, App\ namespace)
    ├── database/       <- schema.sql, seed.sql
    ├── storage/        <- sessions/cache/logs (writable)
    └── .env            <- real credentials (NEVER committed)
```

Note: the workflow uploads the whole `api/` tree, so the front controller
lands at `public_html/api/public/index.php`. The root `.htaccess` rewrites
`/api/*` to it, and `/uploads/*` to `api/public/uploads/` — never use
`public_html/api/index.php` (it does not exist).

## 3. Database

1. cPanel → MySQL Databases → create `concept_store` DB + user, ALL PRIVILEGES.
2. Import in order (phpMyAdmin → Import, or CLI):
   - `api/database/schema.sql` (idempotent — drops and recreates all tables)
   - `api/database/seed.sql` (fresh installs / resets only; wipes orders)
3. CLI equivalent:
   `mysql -u<user> -p<pass> <dbname> < api/database/schema.sql && mysql -u<user> -p<pass> <dbname> < api/database/seed.sql`

## 4. Configuration

1. Copy `deploy/env.example` to `api/.env` on the server (or create via cPanel File Manager).
2. Set `APP_URL`, `DB_*`, `STORE_CURRENCY`, `PAYMENT_DRIVERS`, `WEBHOOK_SECRET_SANDBOX`, `MAIL_FROM`.
3. `SESSION_SECURE_COOKIE=true` only when the site serves HTTPS (MK-Host SSL).
4. All keys are read through `api/src/Core/Config.php` — the only env reader. Keys marked
   `[read]` in the template are the ones the backend consumes; the rest are reserved.

## 5. Automated deploy (GitHub Actions)

`.github/workflows/deploy-mkhost.yml` runs on push to `main`:

1. Builds the SPA (`npm ci && npm run build` in `apps/web`).
2. Uploads `apps/web/dist/*` to `public_html/` via FTP/SFTP.
3. Uploads `api/` (excluding `.env`, `storage/` contents) to `public_html/api/`.

Required repository secrets:

| Secret | Purpose |
|---|---|
| `FTP_SERVER` | cPanel host (e.g. ftp.mkhost.com or the domain) |
| `FTP_USERNAME` | cPanel/FTP account |
| `FTP_PASSWORD` | FTP password |
| `FTP_SERVER_DIR` | target dir, usually `/public_html` |

Manual deploy: build locally (`cd apps/web && npm ci && npm run build`), upload
`dist/` contents to `public_html/`, upload `api/` next to it, then run steps 3–4.

## 6. Post-deploy smoke test

1. `https://<domain>/api/health` returns `{"status":"ok",...}`.
2. Home page renders; a product page renders with variants.
3. Add to cart → `/cart` shows lines → checkout with COD → confirmation page.
4. Admin login at `/admin` (seeded account — see `api/database/seed.sql`) works.
5. Upload a product image in admin (MIME validation rejects non-images).
6. `.env` is NOT reachable: `https://<domain>/api/.env` → 403.

## 7. File permissions

- `public_html/api/public/uploads/` and `public_html/api/storage/` must be writable by the PHP user.
- Everything else read-only. Do not chmod 777.