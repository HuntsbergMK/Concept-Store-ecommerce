<?php
/**
 * Collection endpoints: GET /api/collections (active list), GET /api/collections/{slug}.
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Response;
use App\Models\Collection;

class CollectionController
{
    public function index(array $params): void
    {
        $collections = Collection::activeList();
        $counts = $this->productCounts(array_map(static fn (array $c): int => (int) $c['id'], $collections));
        $collections = array_map(
            static fn (array $collection): array => array_merge($collection, ['product_count' => $counts[(int) $collection['id']] ?? 0]),
            $collections
        );
        Response::json(['collections' => $collections]);
    }

    /** @param array<int> $collectionIds @return array<int, int> */
    private function productCounts(array $collectionIds): array
    {
        $out = array_fill_keys($collectionIds, 0);
        if ($collectionIds === []) {
            return $out;
        }
        $placeholders = implode(',', array_fill(0, count($collectionIds), '?'));
        $stmt = \App\Core\Database::connection()->prepare(
            'SELECT collection_id, COUNT(*) AS cnt FROM product_collections WHERE collection_id IN (' . $placeholders . ') GROUP BY collection_id'
        );
        $stmt->execute($collectionIds);
        foreach ($stmt->fetchAll(\PDO::FETCH_ASSOC) as $row) {
            $out[(int) $row['collection_id']] = (int) $row['cnt'];
        }
        return $out;
    }

    public function show(array $params): void
    {
        $collection = Collection::findBySlug((string) $params['slug']);
        if ($collection === null || (int) $collection['is_active'] !== 1) {
            throw HttpException::notFound('collection_not_found');
        }
        Response::json(['collection' => $collection]);
    }
}