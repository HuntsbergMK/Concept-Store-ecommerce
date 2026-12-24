<?php
declare(strict_types=1);

namespace App\Models;

class Product extends Model
{
    protected static string $table = 'products';

    public static function findBySlug(string $slug): ?array
    {
        $stmt = \App\Core\Database::connection()->prepare('SELECT * FROM products WHERE slug = :s LIMIT 1');
        $stmt->execute(['s' => $slug]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    /**
     * Searchable product list (storefront). Prices are integer MINOR units.
     *
     * @return array{items: array<int, array<string, mixed>>, total: int}
     */
    public static function search(string $q, ?int $categoryId, int $page, int $perPage, bool $includeInactive = false, bool $onlyNew = false, ?int $collectionId = null, ?int $lookId = null): array
    {
        $where = [];
        $params = [];
        if (!$includeInactive) {
            $where[] = 'p.is_active = 1';
        }
        if ($onlyNew) {
            $where[] = 'p.is_new = 1';
        }
        if ($q !== '') {
            // PDO does not allow reusing one named placeholder; use three distinct ones.
            $where[] = '(p.name LIKE :q1 OR p.sku LIKE :q2 OR p.description LIKE :q3)';
            $params['q1'] = $params['q2'] = $params['q3'] = '%' . $q . '%';
        }
        if ($categoryId !== null && $categoryId > 0) {
            $where[] = 'p.category_id = :cat';
            $params['cat'] = $categoryId;
        }
        if ($collectionId !== null && $collectionId > 0) {
            $where[] = 'EXISTS (SELECT 1 FROM product_collections pc WHERE pc.product_id = p.id AND pc.collection_id = :coll)';
            $params['coll'] = $collectionId;
        }
        if ($lookId !== null && $lookId > 0) {
            $where[] = 'EXISTS (SELECT 1 FROM look_products lp WHERE lp.product_id = p.id AND lp.look_id = :look)';
            $params['look'] = $lookId;
        }
        $whereSql = $where === [] ? '' : ' WHERE ' . implode(' AND ', $where);

        $countStmt = \App\Core\Database::connection()->prepare(
            'SELECT COUNT(*) FROM products p' . $whereSql
        );
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $offset = max(0, ($page - 1) * $perPage);
        $stmt = \App\Core\Database::connection()->prepare(
            'SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                    MIN(v.price) AS min_price_minor, SUM(v.stock) AS total_stock,
                    (SELECT v2.id FROM product_variants v2 
                     WHERE v2.product_id = p.id AND v2.is_active = 1 
                     ORDER BY v2.price ASC LIMIT 1) AS variant_id,
                    (SELECT pi.path FROM product_images pi 
                     WHERE pi.product_id = p.id 
                     ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC 
                     LIMIT 1) AS image_path
             FROM products p
             LEFT JOIN product_variants v ON v.product_id = p.id
             LEFT JOIN categories c ON c.id = p.category_id' . $whereSql . '
             GROUP BY p.id
             ORDER BY p.is_featured DESC, p.id DESC
             LIMIT ' . $perPage . ' OFFSET ' . $offset
        );
        $stmt->execute($params);

        return ['items' => $stmt->fetchAll(), 'total' => $total];
    }
}