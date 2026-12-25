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

    /**
     * Faceted counts for storefront filter dropdowns. Each facet counts how many
     * active products would match IF that facet value were selected, on top of
     * the OTHER active filters (q, category, collection, look, only_new).
     *
     * @return array{categories: array<int, array{id: int, count: int}>,
     *               collections: array<int, array{id: int, count: int}>,
     *               looks: array<int, array{id: int, count: int}>}
     */
    public static function facetCounts(string $q, int $categoryId, int $collectionId, int $lookId, bool $onlyNew): array
    {
        $pdo = \App\Core\Database::connection();

        // Shared predicates built once; each facet query re-uses them with the
        // facet's own dimension removed (classic faceted-search semantics).
        $where = ['p.is_active = 1'];
        $params = [];
        if ($q !== '') {
            $where[] = '(p.name LIKE :q1 OR p.sku LIKE :q2 OR p.description LIKE :q3)';
            $params['q1'] = $params['q2'] = $params['q3'] = '%' . $q . '%';
        }
        if ($onlyNew) {
            $where[] = 'p.is_new = 1';
        }

        $categories = [];
        {
            $w = $where;
            $p = $params;
            if ($categoryId > 0) {
                $w[] = 'p.category_id = :cat';
                $p['cat'] = $categoryId;
            }
            if ($collectionId > 0) {
                $w[] = 'EXISTS (SELECT 1 FROM product_collections pc WHERE pc.product_id = p.id AND pc.collection_id = :coll)';
                $p['coll'] = $collectionId;
            }
            if ($lookId > 0) {
                $w[] = 'EXISTS (SELECT 1 FROM look_products lp WHERE lp.product_id = p.id AND lp.look_id = :look)';
                $p['look'] = $lookId;
            }
            $stmt = $pdo->prepare(
                'SELECT p.category_id AS id, COUNT(*) AS cnt FROM products p WHERE ' . implode(' AND ', $w) . ' AND p.category_id IS NOT NULL GROUP BY p.category_id'
            );
            $stmt->execute($p);
            foreach ($stmt->fetchAll(\PDO::FETCH_ASSOC) as $row) {
                $categories[(int) $row['id']] = (int) $row['cnt'];
            }
        }

        $collections = [];
        {
            $w = $where;
            $p = $params;
            if ($categoryId > 0) {
                $w[] = 'p.category_id = :cat';
                $p['cat'] = $categoryId;
            }
            if ($collectionId > 0) {
                $w[] = 'pc.collection_id = :coll';
                $p['coll'] = $collectionId;
            }
            if ($lookId > 0) {
                $w[] = 'EXISTS (SELECT 1 FROM look_products lp WHERE lp.product_id = p.id AND lp.look_id = :look)';
                $p['look'] = $lookId;
            }
            $stmt = $pdo->prepare(
                'SELECT pc.collection_id AS id, COUNT(*) AS cnt
                 FROM products p
                 INNER JOIN product_collections pc ON pc.product_id = p.id
                 WHERE ' . implode(' AND ', $w) . '
                 GROUP BY pc.collection_id'
            );
            $stmt->execute($p);
            foreach ($stmt->fetchAll(\PDO::FETCH_ASSOC) as $row) {
                $collections[(int) $row['id']] = (int) $row['cnt'];
            }
        }

        $looks = [];
        {
            $w = $where;
            $p = $params;
            if ($categoryId > 0) {
                $w[] = 'p.category_id = :cat';
                $p['cat'] = $categoryId;
            }
            if ($collectionId > 0) {
                $w[] = 'EXISTS (SELECT 1 FROM product_collections pc WHERE pc.product_id = p.id AND pc.collection_id = :coll)';
                $p['coll'] = $collectionId;
            }
            if ($lookId > 0) {
                $w[] = 'lp.look_id = :look';
                $p['look'] = $lookId;
            }
            $stmt = $pdo->prepare(
                'SELECT lp.look_id AS id, COUNT(*) AS cnt
                 FROM products p
                 INNER JOIN look_products lp ON lp.product_id = p.id
                 WHERE ' . implode(' AND ', $w) . '
                 GROUP BY lp.look_id'
            );
            $stmt->execute($p);
            foreach ($stmt->fetchAll(\PDO::FETCH_ASSOC) as $row) {
                $looks[(int) $row['id']] = (int) $row['cnt'];
            }
        }

        // Fill every active facet value (0 when it matches nothing under the
        // other filters) so dropdowns stay stable and options never vanish.
        $fill = static function (array $rows, array $counts): array {
            $out = [];
            foreach ($rows as $row) {
                $out[] = ['id' => (int) $row['id'], 'count' => $counts[(int) $row['id']] ?? 0];
            }
            return $out;
        };

        return [
            'categories'  => $fill(\App\Models\Category::activeTree(), $categories),
            'collections' => $fill(\App\Models\Collection::activeList(), $collections),
            'looks'       => $fill(\App\Models\Look::activeList(), $looks),
        ];
    }
}