<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\Database;

/**
 * Database-backed cart item. One row per (cart_token, variant_id).
 * Replaces the fragile $_SESSION['cart'] approach — survives session restarts,
 * works across multiple PHP workers, and is trivially auditable.
 */
final class CartItem extends Model
{
    protected static string $table = 'cart_items';

    /** @return array<string, mixed>|null */
    public static function findByTokenAndVariant(string $cartToken, int $variantId): ?array
    {
        $stmt = Database::connection()->prepare(
            'SELECT * FROM cart_items WHERE cart_token = ? AND variant_id = ? LIMIT 1'
        );
        $stmt->execute([$cartToken, $variantId]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    /** @return array<int, array<string, mixed>> */
    public static function allForToken(string $cartToken): array
    {
        $stmt = Database::connection()->prepare(
            'SELECT * FROM cart_items WHERE cart_token = ? ORDER BY id ASC'
        );
        $stmt->execute([$cartToken]);
        return $stmt->fetchAll();
    }

    public static function upsert(string $cartToken, int $variantId, int $qty): void
    {
        $stmt = Database::connection()->prepare(
            'INSERT INTO cart_items (cart_token, variant_id, qty) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE qty = VALUES(qty)'
        );
        $stmt->execute([$cartToken, $variantId, $qty]);
    }

    public static function updateQty(string $cartToken, int $variantId, int $qty): void
    {
        $stmt = Database::connection()->prepare(
            'UPDATE cart_items SET qty = ? WHERE cart_token = ? AND variant_id = ?'
        );
        $stmt->execute([$qty, $cartToken, $variantId]);
    }

    public static function remove(string $cartToken, int $variantId): void
    {
        $stmt = Database::connection()->prepare(
            'DELETE FROM cart_items WHERE cart_token = ? AND variant_id = ?'
        );
        $stmt->execute([$cartToken, $variantId]);
    }

    public static function clear(string $cartToken): void
    {
        $stmt = Database::connection()->prepare('DELETE FROM cart_items WHERE cart_token = ?');
        $stmt->execute([$cartToken]);
    }
}
