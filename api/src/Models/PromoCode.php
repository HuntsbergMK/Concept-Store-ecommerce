<?php
declare(strict_types=1);

namespace App\Models;

class PromoCode extends Model
{
    protected static string $table = 'promo_codes';

    /**
     * Find a redeemable code (active window, not expired, under usage cap).
     */
    public static function findActive(string $code): ?array
    {
        $stmt = \App\Core\Database::connection()->prepare(
            "SELECT * FROM promo_codes
             WHERE code = :c AND is_active = 1
               AND (starts_at IS NULL OR starts_at <= NOW())
               AND (expires_at IS NULL OR expires_at > NOW())
               AND (max_uses IS NULL OR used_count < max_uses)
             LIMIT 1"
        );
        $stmt->execute(['c' => strtoupper(trim($code))]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    public static function incrementUses(int $id): void
    {
        $stmt = \App\Core\Database::connection()->prepare(
            'UPDATE promo_codes SET used_count = used_count + 1 WHERE id = :id'
        );
        $stmt->execute(['id' => $id]);
    }
}