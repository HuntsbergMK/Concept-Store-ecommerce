<?php
declare(strict_types=1);

namespace App\Models;

class Order extends Model
{
    protected static string $table = 'orders';

    public static function findByRef(string $ref): ?array
    {
        $stmt = \App\Core\Database::connection()->prepare('SELECT * FROM orders WHERE order_ref = :r LIMIT 1');
        $stmt->execute(['r' => $ref]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    public static function findByIdempotencyKey(string $key): ?array
    {
        $stmt = \App\Core\Database::connection()->prepare(
            'SELECT * FROM orders WHERE idempotency_key = :k LIMIT 1'
        );
        $stmt->execute(['k' => $key]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    /** @return array<int, array<string, mixed>> */
    public static function recent(int $limit = 50, int $offset = 0): array
    {
        $stmt = \App\Core\Database::connection()->prepare(
            'SELECT * FROM orders ORDER BY id DESC LIMIT ' . max(1, $limit) . ' OFFSET ' . max(0, $offset)
        );
        $stmt->execute();
        return $stmt->fetchAll();
    }
}