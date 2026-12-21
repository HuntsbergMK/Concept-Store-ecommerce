<?php
declare(strict_types=1);

namespace App\Models;

class ProductVariant extends Model
{
    protected static string $table = 'product_variants';

    /** @return array<int, array<string, mixed>> */
    public static function forProduct(int $productId): array
    {
        $stmt = \App\Core\Database::connection()->prepare(
            'SELECT * FROM product_variants WHERE product_id = :p ORDER BY id ASC'
        );
        $stmt->execute(['p' => $productId]);
        return $stmt->fetchAll();
    }

    public static function findBySku(string $sku): ?array
    {
        $stmt = \App\Core\Database::connection()->prepare('SELECT * FROM product_variants WHERE sku = :s LIMIT 1');
        $stmt->execute(['s' => $sku]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    /** Re-read a variant row with a row lock (inside a transaction). */
    public static function findForUpdate(int $id): ?array
    {
        $stmt = \App\Core\Database::connection()->prepare(
            'SELECT * FROM product_variants WHERE id = :id FOR UPDATE'
        );
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }
}