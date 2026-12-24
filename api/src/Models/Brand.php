<?php

declare(strict_types=1);

namespace App\Models;

/**
 * Brand — a storefront brand page (lookbook-style, admin-editable).
 * Fields: name, slug, logo_path, image_path, description (multi-row),
 * is_active, sort_order.
 */
class Brand extends Model
{
    protected static string $table = 'brands';

    public static function findBySlug(string $slug): ?array
    {
        $stmt = \App\Core\Database::connection()->prepare('SELECT * FROM brands WHERE slug = :s LIMIT 1');
        $stmt->execute(['s' => $slug]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    /** @return array<int, array<string, mixed>> */
    public static function activeList(): array
    {
        return self::all('sort_order ASC, id ASC', 'is_active = 1');
    }
}