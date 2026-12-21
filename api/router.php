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

// Uploaded media (/uploads/*) is served from the API's uploads dir.
if (str_starts_with($uri, '/uploads/')) {
    $up = __DIR__ . '/public/uploads' . substr($uri, strlen('/uploads'));
    if (is_file($up) && !str_ends_with($up, '.php')) {
        header('Content-Type: ' . (['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'][strtolower(pathinfo($up, PATHINFO_EXTENSION))] ?? 'application/octet-stream'));
        readfile($up);
        return;
    }
    http_response_code(404);
    return;
}

// Serve existing static files (SPA assets) — never PHP execution inside uploads.
if ($uri !== '/' && is_file($file)) {
    return false; // built-in server serves it
}

// API requests go through the front controller; everything else is a 404
// (the SPA is served by the Vite dev server on :5173 in development).
if (str_starts_with($uri, '/api/')) {
    require $public . '/index.php';
    return;
}

http_response_code(404);