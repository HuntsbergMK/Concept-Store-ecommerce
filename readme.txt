HOW TO TEST IN BROWSER
- Open http://localhost:5173 — the storefront. Browse products, add to cart, checkout with COD.
- Admin panel: http://localhost:5173/admin — login with the seeded account:
  admin@concept-store.example / Admin#1234 (from api/database/seed.sql).

HOW TO START IT YOURSELF NEXT TIME (3 terminals)
bash
1. MySQL (skip if already running — check with: netstat -ano | findstr :3306)
C:/Users/zoran/tools/mysql84/bin/mysqld.exe --port=3306 --datadir=C:/Users/zoran/tools/mysql84/data --socket="" --console

2. PHP API (from project root — the path api/router.php is RELATIVE, so the cd is mandatory)
cd C:/Users/zoran/projects/Concept-Store-ecommerce
C:/Users/zoran/tools/php/php.exe -S 127.0.0.1:8080 api/router.php

   If you see "Failed opening required 'api/router.php'", a php.exe is already
   running on :8080 but was started from the wrong directory (or an old one).
   Find and kill the stale process(es), then re-run the two lines above:
     tasklist /FI "IMAGENAME eq php.exe"
     powershell.exe -NoProfile -Command "Stop-Process -Name php -Force"
   (Note: port 8080 root URL / returns 404 by design — only /api/* is served
   there; the storefront is the Vite dev server on :5173.)

3. Frontend
cd C:/Users/zoran/projects/Concept-Store-ecommerce/apps/web
npm run dev


Quick smoke checks (any terminal):
bash
curl http://127.0.0.1:8080/api/health        # API alive
curl http://localhost:5173/api/products      # SPA proxy -> API works