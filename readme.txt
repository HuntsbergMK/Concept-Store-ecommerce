HOW TO TEST IN BROWSER
- Open http://localhost:5173 — the storefront. Browse products, add to cart, checkout with COD.
- Admin panel: http://localhost:5173/admin — login with the seeded account:
  admin@concept-store.example / Admin#1234 (from api/database/seed.sql).

HOW TO START IT YOURSELF NEXT TIME (3 terminals)
bash
1. MySQL (skip if already running — check with: netstat -ano | findstr :3306)
C:/Users/zoran/tools/mysql84/bin/mysqld.exe --port=3306 --datadir=C:/Users/zoran/tools/mysql84/data --socket="" --console

2. PHP API (from project root)
cd C:/Users/zoran/projects/Concept-Store-ecommerce
C:/Users/zoran/tools/php/php.exe -S 127.0.0.1:8080 api/router.php

3. Frontend
cd C:/Users/zoran/projects/Concept-Store-ecommerce/apps/web
npm run dev


Quick smoke checks (any terminal):
bash
curl http://127.0.0.1:8080/api/health        # API alive
curl http://localhost:5173/api/products      # SPA proxy -> API works