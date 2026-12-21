<?php
/**
 * File-backed rate limiter (no Redis on shared hosting).
 * Counters keyed by ip+endpoint in storage/cache/, fixed window.
 */
declare(strict_types=1);

namespace App\Core;

class RateLimiter
{
    private const WINDOW_SEC = 60;

    /**
     * Consume one hit; throws 429 when the limit is exceeded.
     *
     * @param string $bucket  logical bucket name, e.g. 'auth.login', 'checkout'
     * @param int    $limit   max hits per window
     */
    public static function hit(string $bucket, int $limit = 20): void
    {
        $key = hash('sha256', $bucket . '|' . Request::ip());
        $dir = dirname(__DIR__, 2) . '/storage/cache';
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        $file = $dir . '/rl_' . $key;

        $hits = 0;
        $reset = time() + self::WINDOW_SEC;
        if (is_file($file)) {
            $data = json_decode((string) file_get_contents($file), true);
            if (is_array($data) && ($data['reset'] ?? 0) > time()) {
                $hits  = (int) ($data['hits'] ?? 0);
                $reset = (int) $data['reset'];
            }
        }

        $hits++;
        if ($hits > $limit) {
            throw HttpException::tooManyRequests();
        }

        @file_put_contents($file, json_encode(['hits' => $hits, 'reset' => $reset]));
    }
}