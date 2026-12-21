<?php
declare(strict_types=1);

namespace App\Models;

class ProductImage extends Model
{
    protected static string $table = 'product_images';

    /** @return array<int, array<string, mixed>> */
    public static function forProduct(int $productId): array
    {
        $stmt = \App\Core\Database::connection()->prepare(
            'SELECT * FROM product_images WHERE product_id = :p ORDER BY sort_order ASC, id ASC'
        );
        $stmt->execute(['p' => $productId]);
        return $stmt->fetchAll();
    }

    public static function deleteForProduct(int $productId): void
    {
        $stmt = \App\Core\Database::connection()->prepare('DELETE FROM product_images WHERE product_id = :p');
        $stmt->execute(['p' => $productId]);
    }
}