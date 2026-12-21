<?php
/**
 * Global error handling: every exception renders as JSON {ok:false, error}.
 * Unknown exceptions => 500 with generic message (details logged, never leaked).
 */
declare(strict_types=1);

namespace App\Core;

class ErrorHandler
{
    public static function register(): void
    {
        error_reporting(E_ALL);
        ini_set('display_errors', '0');

        set_exception_handler(static function (\Throwable $e): void {
            self::render($e);
        });
    }

    public static function render(\Throwable $e): void
    {
        if (headers_sent()) {
            return;
        }

        self::log($e);

        if ($e instanceof HttpException) {
            Response::error($e->status(), $e->getMessage(), $e->context());
            return;
        }

        error_log(sprintf('[api] %s: %s @ %s:%d', $e::class, $e->getMessage(), $e->getFile(), $e->getLine()));
        Response::error(500, 'internal_error');
    }

    private static function log(\Throwable $e): void
    {
        $dir = dirname(__DIR__, 2) . '/storage/logs';
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        @file_put_contents(
            $dir . '/errors.log',
            sprintf('[%s] %s: %s in %s:%d\n', date('Y-m-d H:i:s'), $e::class, $e->getMessage(), $e->getFile(), $e->getLine()),
            FILE_APPEND
        );
    }
}