<?php
/**
 * Front controller — the ONLY file the web server executes.
 *
 * Apache (.htaccess) rewrites everything under /api to this file; everything
 * else goes to the SPA index.html. With `php -S` (dev), use api/router.php.
 */
declare(strict_types=1);

use App\Core\Csrf;
use App\Core\ErrorHandler;
use App\Core\Request;
use App\Core\Response;
use App\Core\Router;
use App\Controllers\AdminCategoryController;
use App\Controllers\AdminBrandController;
use App\Controllers\AdminCollectionController;
use App\Controllers\AdminLookController;
use App\Controllers\AdminOrderController;
use App\Controllers\AdminProductController;
use App\Controllers\AdminPromoController;
use App\Controllers\AuthController;
use App\Controllers\CartController;
use App\Controllers\BrandsController;
use App\Controllers\CategoryController;
use App\Controllers\CollectionController;
use App\Controllers\LookbookController;
use App\Controllers\OrderController;
use App\Controllers\ProductController;
use App\Controllers\WebhookController;
use App\Middleware\Auth;

define('API_ROOT', __DIR__);

require __DIR__ . '/../src/autoload.php';
require __DIR__ . '/../src/Core/Database.php';
require __DIR__ . '/../src/Middleware/Auth.php'; // procedural middleware helpers

// Load .env BEFORE any Config::get() call (Database, Csrf, etc.)
App\Core\Config::load();

ErrorHandler::register();

// Persist sessions under api/storage/sessions (must exist and be writable)
$sessionDir = API_ROOT . '/../storage/sessions';
if (!is_dir($sessionDir)) {
    @mkdir($sessionDir, 0775, true);
}
if (is_dir($sessionDir)) {
    session_save_path($sessionDir);
}

session_name('cs_session');
session_set_cookie_params([
    'lifetime' => 0,
    'path'     => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure'   => (($_SERVER['HTTPS'] ?? '') === 'on'),
]);
session_start();

$router = new Router();

// ---- Storefront (public) ----
$router->get('/api/health', static function (array $params): void {
    Response::json(['status' => 'ok', 'time' => gmdate('c'), 'version' => '1.0.0']);
});
$router->get('/api/products', [ProductController::class, 'index']);
$router->get('/api/products/slug/{slug}', [ProductController::class, 'showBySlug']);
$router->get('/api/products/{id}', [ProductController::class, 'show']);
$router->get('/api/categories', [CategoryController::class, 'index']);
$router->get('/api/categories/{slug}', [CategoryController::class, 'show']);
$router->get('/api/collections', [CollectionController::class, 'index']);
$router->get('/api/collections/{slug}', [CollectionController::class, 'show']);
$router->get('/api/lookbook', [LookbookController::class, 'index']);
$router->get('/api/lookbook/{slug}', [LookbookController::class, 'show']);
$router->get('/api/brands', [BrandsController::class, 'index']);
$router->get('/api/brands/{slug}', [BrandsController::class, 'show']);

// ---- Cart (session; CSRF applies to POST/PATCH/DELETE via the Router gate) ----
$router->get('/api/cart', [CartController::class, 'index']);
$router->post('/api/cart', [CartController::class, 'add']);
$router->patch('/api/cart', [CartController::class, 'setQty']);
$router->delete('/api/cart/{variant_id}', [CartController::class, 'remove']);
$router->post('/api/cart/promo', [CartController::class, 'applyPromo']);
$router->delete('/api/cart/promo', [CartController::class, 'clearPromo']);

// ---- Auth (rate-limited) ----
$router->post('/api/auth/login', [AuthController::class, 'login'], [\App\Middleware\throttle_auth(...)]);
$router->post('/api/auth/logout', [AuthController::class, 'logout']);
$router->get('/api/auth/me', [AuthController::class, 'me']);
$router->get('/api/auth/csrf', [AuthController::class, 'csrf']);

// ---- Orders (checkout rate-limited; Idempotency-Key optional) ----
$router->post('/api/orders', [OrderController::class, 'store'], [\App\Middleware\throttle_checkout(...)]);
$router->get('/api/orders', [OrderController::class, 'index']);
$router->get('/api/orders/{id}', [OrderController::class, 'show']);
$router->post('/api/orders/{id}/cancel', [OrderController::class, 'cancel']);

// ---- Webhooks (CSRF-exempt; HMAC-verified inside controller) ----
$router->post('/api/webhooks/{driver}', [WebhookController::class, 'handle'], [], true);

// ---- Admin (require_admin middleware) ----
$admin = [\App\Middleware\require_admin(...)];
$router->get('/api/admin/products', [AdminProductController::class, 'index'], $admin);
$router->post('/api/admin/products', [AdminProductController::class, 'store'], $admin);
$router->get('/api/admin/products/{id}', [AdminProductController::class, 'show'], $admin);
$router->put('/api/admin/products/{id}', [AdminProductController::class, 'update'], $admin);
$router->delete('/api/admin/products/{id}', [AdminProductController::class, 'destroy'], $admin);
$router->post('/api/admin/products/{id}/images', [AdminProductController::class, 'uploadImages'], $admin);
$router->post('/api/admin/products/{id}/images/reorder', [AdminProductController::class, 'reorderImages'], $admin);
$router->post('/api/admin/products/{id}/images/{imageId}/primary', [AdminProductController::class, 'setPrimaryImage'], $admin);
$router->delete('/api/admin/images/{id}', [AdminProductController::class, 'deleteImage'], $admin);

$router->get('/api/admin/categories', [AdminCategoryController::class, 'index'], $admin);
$router->post('/api/admin/categories', [AdminCategoryController::class, 'store'], $admin);
$router->put('/api/admin/categories/{id}', [AdminCategoryController::class, 'update'], $admin);
$router->delete('/api/admin/categories/{id}', [AdminCategoryController::class, 'destroy'], $admin);

$router->get('/api/admin/collections', [AdminCollectionController::class, 'index'], $admin);
$router->post('/api/admin/collections', [AdminCollectionController::class, 'store'], $admin);
$router->put('/api/admin/collections/{id}', [AdminCollectionController::class, 'update'], $admin);
$router->post('/api/admin/collections/{id}/image', [AdminCollectionController::class, 'uploadImage'], $admin);
$router->delete('/api/admin/collections/{id}', [AdminCollectionController::class, 'destroy'], $admin);

$router->get('/api/admin/looks', [AdminLookController::class, 'index'], $admin);
$router->post('/api/admin/looks', [AdminLookController::class, 'store'], $admin);
$router->put('/api/admin/looks/{id}', [AdminLookController::class, 'update'], $admin);
$router->post('/api/admin/looks/{id}/image', [AdminLookController::class, 'uploadImage'], $admin);
$router->delete('/api/admin/looks/{id}', [AdminLookController::class, 'destroy'], $admin);

// Admin brands
$router->get('/api/admin/brands', [AdminBrandController::class, 'index'], $admin);
$router->post('/api/admin/brands', [AdminBrandController::class, 'store'], $admin);
$router->put('/api/admin/brands/{id}', [AdminBrandController::class, 'update'], $admin);
$router->post('/api/admin/brands/{id}/image', [AdminBrandController::class, 'uploadImage'], $admin);
$router->post('/api/admin/brands/{id}/logo', [AdminBrandController::class, 'uploadLogo'], $admin);
$router->delete('/api/admin/brands/{id}', [AdminBrandController::class, 'destroy'], $admin);

// Promo routes
$router->get('/api/admin/promos', [AdminPromoController::class, 'index'], $admin);
$router->post('/api/admin/promos', [AdminPromoController::class, 'store'], $admin);
$router->put('/api/admin/promos/{id}', [AdminPromoController::class, 'update'], $admin);
$router->delete('/api/admin/promos/{id}', [AdminPromoController::class, 'destroy'], $admin);

$router->get('/api/admin/orders', [AdminOrderController::class, 'index'], $admin);
$router->get('/api/admin/orders/{id}', [AdminOrderController::class, 'show'], $admin);
$router->patch('/api/admin/orders/{id}', [AdminOrderController::class, 'update'], $admin);



$router->dispatch($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI']);