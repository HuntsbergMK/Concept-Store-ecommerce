<?php
/**
 * Session-auth helpers. Admin/staff users log in via /api/auth/login
 * (password_hash/verify); the session carries user_id + role.
 * Guests have no user row and may browse + checkout.
 */
declare(strict_types=1);

namespace App\Middleware;

use App\Core\HttpException;
use App\Core\Request;

class Auth
{
    private const SESSION_KEY = 'user_…d';

    /** @return array<string, mixed>|null the logged-in user row */
    public static function user(): ?array
    {
        $id = $_SESSION[self::SESSION_KEY] ?? null;
        if ($id === null || !is_int($id)) {
            return null;
        }
        $stmt = \App\Core\Database::connection()->prepare('SELECT * FROM users WHERE id = :id AND is_active = 1 LIMIT 1');
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    public static function login(int $userId): void
    {
        session_regenerate_id(true);
        $_SESSION[self::SESSION_KEY] = $userId;
    }

    public static function logout(): void
    {
        unset($_SESSION[self::SESSION_KEY]);
    }

    public static function isAdmin(): bool
    {
        $u = self::user();
        return $u !== null && in_array((string) $u['role'], ['admin', 'staff'], true);
    }
}

/** Route middleware: require a logged-in admin/staff. */
function require_admin(callable $next): void
{
    if (!Auth::isAdmin()) {
        throw HttpException::unauthorized('admin_required');
    }
    $next();
}

/** Route middleware: rate-limit the checkout endpoint. */
function throttle_checkout(callable $next): void
{
    \App\Core\RateLimiter::hit('checkout', 10);
    $next();
}

/** Route middleware: rate-limit auth attempts (brute-force guard). */
function throttle_auth(callable $next): void
{
    \App\Core\RateLimiter::hit('auth', 10);
    $next();
}