<?php
/**
 * Configuration: parses api/.env itself (the ONLY place env values are read).
 * Nothing else in the codebase may call getenv()/$_ENV directly.
 */
declare(strict_types=1);

namespace App\Core;

class Config
{
    private static ?array $values = null;

    public static function load(?string $envFile = null): void
    {
        $envFile = $envFile ?? (defined('APP_ROOT') ? APP_ROOT . '/.env' : dirname(__DIR__, 2) . '/.env');
        $values = [];

        if (is_file($envFile)) {
            $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            foreach ($lines as $line) {
                $line = trim($line);
                if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
                    continue;
                }
                [$key, $value] = explode('=', $line, 2);
                $key = trim($key);
                $value = trim($value);

                if ($value !== '' && ($value[0] === '"' || $value[0] === "'")) {
                    $quote = $value[0];
                    $end = strrpos($value, $quote);
                    if ($end !== false && $end > 0) {
                        $value = substr($value, 1, $end - 1);
                    }
                } elseif (($hash = strpos($value, ' #')) !== false) {
                    $value = rtrim(substr($value, 0, $hash));
                }

                if ($key !== '') {
                    $values[$key] = $value;
                }
            }
        }

        self::$values = $values;
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        return self::$values[$key] ?? $default;
    }

    public static function int(string $key, int $default = 0): int
    {
        $v = self::$values[$key] ?? null;
        return $v === null || $v === '' ? $default : (int) $v;
    }

    public static function bool(string $key, bool $default = false): bool
    {
        $value = self::$values[$key] ?? null;
        if ($value === null) {
            return $default;
        }
        return in_array(strtolower($value), ['1', 'true', 'yes', 'on'], true);
    }

    public static function all(): array
    {
        return self::$values ?? [];
    }
}