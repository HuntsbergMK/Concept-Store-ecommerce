<?php
/**
 * Dev-server router for `php -S 127.0.0.1:8080 api/router.php`.
 * Serves real files under api/public/ directly; everything else (the SPA and
 * /api/*) goes through the front controller. Mirrors the production .htaccess.
 */
declare(strict_types=1);

$public = __DIR__ . '/public';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$file = $public . str_replace('/', DIRECTORY_SEPARATOR, $uri);

// Serve existing static files (SPA assets, uploads) — never PHP execution inside uploads.
if ($uri !== '/' && is_file($file) && !str_contains($uri, '/uploads/')) {
    return false; // built-in server serves it
}

require $public . '/index.php';