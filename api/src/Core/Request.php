<?php
/**
 * Request accessor: JSON body, query params, headers, client IP.
 */
declare(strict_types=1);

namespace App\Core;

class Request
{
    private static ?array $jsonBody = null;

    /** Parsed JSON body (POST/PUT/PATCH); [] when absent or not JSON. */
    public static function body(): array
    {
        if (self::$jsonBody === null) {
            $raw = file_get_contents('php://input');
            $decoded = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
            self::$jsonBody = is_array($decoded) ? $decoded : (($_SERVER['CONTENT_TYPE'] ?? '') === '' && isset($_POST) ? $_POST : []);
        }
        return self::$jsonBody;
    }

    public static function query(string $key, ?string $default = null): ?string
    {
        $v = $_GET[$key] ?? null;
        return is_string($v) ? $v : $default;
    }

    /** @return array<string, string> */
    public static function allQuery(): array
    {
        $out = [];
        foreach ($_GET as $k => $v) {
            if (is_string($v)) {
                $out[$k] = $v;
            }
        }
        return $out;
    }

    public static function header(string $name): ?string
    {
        $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
        $v = $_SERVER[$key] ?? null;
        return is_string($v) ? $v : null;
    }

    public static function ip(): string
    {
        $fwd = self::header('X-Forwarded-For');
        if ($fwd !== null && $fwd !== '') {
            return trim(explode(',', $fwd)[0]);
        }
        return (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    }

    /** Raw request body (webhook signature verification). */
    public static function raw(): string
    {
        $raw = file_get_contents('php://input');
        return is_string($raw) ? $raw : '';
    }

    public static function reset(): void
    {
        self::$jsonBody = null;
    }
}