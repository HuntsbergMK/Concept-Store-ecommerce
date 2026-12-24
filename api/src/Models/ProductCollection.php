<?php
/**
 * product_collections: many-to-many links between products and collections.
 */
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;

class ProductCollection extends Model
{
    protected static string $table = 'product_collections';
    protected static string $primaryKey = 'product_id';

    /** @return array<int> collection ids linked to the product */
    public static function forIds(int $productId): array
    {
        $stmt = Database::connection()->prepare(
            'SELECT collection_id FROM product_collections WHERE product_id = :p ORDER BY collection_id ASC'
        );
        $stmt->execute(['p' => $productId]);
        return array_map('intval', $stmt->fetchAll(\PDO::FETCH_COLUMN));
    }

    /**
     * Replace all collection links for a product (delete + insert in a transaction).
     * Validates every collection id exists in collections.
     *
     * @param array<int> $collectionIds
     */
    public static function setForProduct(int $productId, array $collectionIds): void
    {
        $ids = array_values(array_unique(array_map('intval', $collectionIds)));
        $pdo = Database::connection();
        $ownsTx = !$pdo->inTransaction();
        if ($ownsTx) {
            $pdo->beginTransaction();
        }
        try {
            $pdo->prepare('DELETE FROM product_collections WHERE product_id = :p')->execute(['p' => $productId]);
            if ($ids !== []) {
                $placeholders = implode(',', array_fill(0, count($ids), '?'));
                $check = $pdo->prepare('SELECT COUNT(*) FROM collections WHERE id IN (' . $placeholders . ')');
                $check->execute($ids);
                if ((int) $check->fetchColumn() !== count($ids)) {
                    throw \App\Core\HttpException::badRequest('invalid_collection_id', ['collection_ids' => $ids]);
                }
                $insert = $pdo->prepare('INSERT IGNORE INTO product_collections (product_id, collection_id) VALUES (:p, :c)');
                foreach ($ids as $cid) {
                    $insert->execute(['p' => $productId, 'c' => $cid]);
                }
            }
            if ($ownsTx) {
                $pdo->commit();
            }
        } catch (\Throwable $e) {
            if ($ownsTx) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    /**
     * @param array<int> $productIds
     * @return array<int, array<int>> product_id => collection ids
     */
    public static function collectionIdsForProducts(array $productIds): array
    {
        $ids = array_values(array_unique(array_map('intval', $productIds)));
        $out = array_fill_keys($ids, []);
        if ($ids === []) {
            return $out;
        }
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $stmt = Database::connection()->prepare(
            'SELECT product_id, collection_id FROM product_collections WHERE product_id IN (' . $placeholders . ') ORDER BY product_id ASC, collection_id ASC'
        );
        $stmt->execute($ids);
        foreach ($stmt->fetchAll(\PDO::FETCH_ASSOC) as $row) {
            $out[(int) $row['product_id']][] = (int) $row['collection_id'];
        }
        return $out;
    }
}