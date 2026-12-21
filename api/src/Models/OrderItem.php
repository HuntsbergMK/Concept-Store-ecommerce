<?php
declare(strict_types=1);

namespace App\Models;

class OrderItem extends Model
{
    protected static string $table = 'order_items';

    /** @return array<int, array<string, mixed>> */
    public static function forOrder(int $orderId): array
    {
        $stmt = \App\Core\Database::connection()->prepare(
            'SELECT * FROM order_items WHERE order_id = :o ORDER BY id ASC'
        );
        $stmt->execute(['o' => $orderId]);
        return $stmt->fetchAll();
    }
}