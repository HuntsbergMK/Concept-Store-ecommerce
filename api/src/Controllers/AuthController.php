<?php
/**
 * Auth endpoints (admin/staff only — guests have no user row).
 * POST /api/auth/login    {email, password}  (rate-limited)
 * POST /api/auth/logout
 * GET  /api/auth/me
 * GET  /api/auth/csrf     issue/refresh CSRF token for the SPA
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Csrf;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Middleware\Auth;
use App\Models\User;

class AuthController
{
    public function login(array $params): void
    {
        $body = Request::body();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');

        if ($email === '' || $password === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            throw HttpException::badRequest('invalid_credentials');
        }

        $user = User::findByEmail($email);
        if ($user === null || !password_verify($password, (string) $user['password_hash']) || (int) $user['is_active'] !== 1) {
            throw HttpException::unauthorized('invalid_credentials');
        }

        Auth::login((int) $user['id']);
        $stmt = \App\Core\Database::connection()->prepare('UPDATE users SET last_login_at = NOW() WHERE id = :id');
        $stmt->execute(['id' => (int) $user['id']]);

        Response::json([
            'user' => self::publicUser($user),
            'csrf_token' => Csrf::token(),
        ]);
    }

    public function logout(array $params): void
    {
        Auth::logout();
        Response::json(['logged_out' => true]);
    }

    public function me(array $params): void
    {
        $user = Auth::user();
        if ($user === null) {
            throw HttpException::unauthorized();
        }
        Response::json(['user' => self::publicUser($user), 'csrf_token' => Csrf::token()]);
    }

    public function csrf(array $params): void
    {
        Response::json(['csrf_token' => Csrf::token()]);
    }

    /** @param array<string, mixed> $user */
    private static function publicUser(array $user): array
    {
        return [
            'id'    => (int) $user['id'],
            'name'  => (string) $user['name'],
            'email' => (string) $user['email'],
            'role'  => (string) $user['role'],
            'locale' => (string) ($user['locale'] ?? 'mk'),
        ];
    }
}