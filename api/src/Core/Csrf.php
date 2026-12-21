<?php
/**
 * CSRF protection for session-authenticated JSON clients.
 * Token issued on GET /api/auth/csrf (or stored server-side at session start),
 * echoed by the SPA in the X-CSRF-Token header on every state-changing request.
 * Webhooks are exempt (HMAC-signed instead) — see Router.
 */
declare(strict_types=1);

namespace App\Core;

class Csrf
{
    private const SESSION_KEY = '***';

    public static function token(): string
    {
        if (empty($_SESSION[self::SESSION_KEY]) || !is_string($_SESSION[self::SESSION_KEY])) {
            $_SESSION[self::SESSION_KEY] = bin2hex(random_bytes(32));
        }
        return $_SESSION[self::SESSION_KEY];
    }

    public static function validate(?string $candidate = null): bool
    {
        if ($candidate === null) {
            $candidate = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? (Request::body()['csrf_token'] ?? '');
        }
        if (!is_string($candidate) || $candidate === '') {
            return false;
        }
        return hash_equals(self::token(), $candidate);
    }
}