<?php
declare(strict_types=1);

namespace App\Models;

class Collection extends Model
{
    protected static string $table = 'collections';

    public static function findBySlug(string $slug): ?array
    {
        $stmt = \App\Core\Database::connection()->prepare('SELECT * FROM collections WHERE slug = :s LIMIT 1');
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