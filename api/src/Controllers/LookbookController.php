<?php
/**
 * Lookbook endpoints: GET /api/lookbook (active list with product counts),
 * GET /api/lookbook/{slug} (look detail + its linked products).
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database;
use App\Core\HttpException;
use App\Core\Response;
use App\Models\Look;
use App\Models\LookProduct;
use App\Models\Product;

class LookbookController
{
    public function index(array $params): void
    {
        $looks = Look::activeList();
        $counts = $this->productCounts(array_map(static fn (array $l): int => (int) $l['id'], $looks));
        $looks = array_map(
            static fn (array $look): array => array_merge($look, ['product_count' => $counts[(int) $look['id']] ?? 0]),
            $looks
        );
        Response::json(['looks' => $looks]);
    }

    public function show(array $params): void
    {
        $look = Look::findBySlug((string) $params['slug']);
        if ($look === null || (int) $look['is_active'] !== 1) {
            throw HttpException::notFound('look_not_found');
        }

        $lookId = (int) $look['id'];
        $stmt = Database::connection()->prepare(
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
             INNER JOIN look_products lp ON lp.product_id = p.id
             LEFT JOIN product_variants v ON v.product_id = p.id
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE lp.look_id = :look AND p.is_active = 1
             GROUP BY p.id
             ORDER BY p.is_featured DESC, p.id DESC'
        );
        $stmt->execute(['look' => $lookId]);
        $rows = $stmt->fetchAll();

        $look['product_count'] = count($rows);
        $look['products'] = array_map(
            static fn (array $row): array => array_merge(
                self::summarize($row),
                ['looks' => LookProduct::forIds((int) $row['id'])]
            ),
            $rows
        );
        Response::json(['look' => $look]);
    }

    /** @param array<int> $lookIds @return array<int, int> */
    private function productCounts(array $lookIds): array
    {
        $out = array_fill_keys($lookIds, 0);
        if ($lookIds === []) {
            return $out;
        }
        $placeholders = implode(',', array_fill(0, count($lookIds), '?'));
        $stmt = Database::connection()->prepare(
            'SELECT look_id, COUNT(*) AS cnt FROM look_products WHERE look_id IN (' . $placeholders . ') GROUP BY look_id'
        );
        $stmt->execute($lookIds);
        foreach ($stmt->fetchAll(\PDO::FETCH_ASSOC) as $row) {
            $out[(int) $row['look_id']] = (int) $row['cnt'];
        }
        return $out;
    }

    /** @param array<string, mixed> $row */
    private static function summarize(array $row): array
    {
        return [
            'id'          => (int) $row['id'],
            'name'        => (string) $row['name'],
            'slug'        => (string) $row['slug'],
            'sku'         => (string) ($row['sku'] ?? ''),
            'category_id' => $row['category_id'] !== null ? (int) $row['category_id'] : null,
            'category'    => isset($row['category_name']) ? ['name' => $row['category_name'], 'slug' => $row['category_slug']] : null,
            'price_minor' => (int) ($row['min_price_minor'] ?? 0),
            'variant_id'  => isset($row['variant_id']) ? (int) $row['variant_id'] : null,
            'is_featured' => (int) ($row['is_featured'] ?? 0) === 1,
            'is_new'      => (int) ($row['is_new'] ?? 0) === 1,
            'in_stock'    => (int) ($row['total_stock'] ?? 0) > 0,
            'image'       => isset($row['image_path']) && $row['image_path'] !== null ? (string) $row['image_path'] : null,
            'short_desc'  => (string) ($row['short_description'] ?? ''),
        ];
    }
}