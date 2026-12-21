<?php
/**
 * PDO singleton: utf8mb4, ERRMODE_EXCEPTION, native prepares (emulation OFF).
 * All queries go through this connection with prepared statements.
 */
declare(strict_types=1);

namespace App\Core;

class Database
{
    private static ?\PDO $pdo = null;

    public static function connection(): \PDO
    {
        if (self::$pdo === null) {
            $dsn = sprintf(
                'mysql:host=%s;port=%s;dbname=%s;charset=%s',
                (string) Config::get('DB_HOST', '127.0.0.1'),
                (string) Config::get('DB_PORT', '3306'),
                (string) Config::get('DB_NAME', 'concept_store'),
                (string) Config::get('DB_CHARSET', 'utf8mb4')
            );

            self::$pdo = new \PDO(
                $dsn,
                (string) Config::get('DB_USER', 'csstore'),
                (string) Config::get('DB_PASS', ''),
                [
                    \PDO::ATTR_ERRMODE            => \PDO::ERRMODE_EXCEPTION,
                    \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
                    \PDO::ATTR_EMULATE_PREPARES   => false,
                    \PDO::ATTR_STRINGIFY_FETCHES  => false,
                ]
            );
        }

        return self::$pdo;
    }

    /** Drop the singleton (tests only). */
    public static function reset(): void
    {
        self::$pdo = null;
    }
}