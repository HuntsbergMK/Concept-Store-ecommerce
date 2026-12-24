<?php
/**
 * look_products: many-to-many links between products and looks.
 */
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;

class LookProduct extends Model
{
    protected static string $table = 'look_products';
    protected static string $primaryKey = 'product_id';

    /** @return array<int> look ids linked to the product */
    public static function forIds(int $productId): array
    {
        $stmt = Database::connection()->prepare(
            'SELECT look_id FROM look_products WHERE product_id = :p ORDER BY look_id ASC'
        );
        $stmt->execute(['p' => $productId]);
        return array_map('intval', $stmt->fetchAll(\PDO::FETCH_COLUMN));
    }

    /**
     * Replace all look links for a product (delete + insert in a transaction).
     * Validates every look id exists in looks.
     *
     * @param array<int> $lookIds
     */
    public static function setForProduct(int $productId, array $lookIds): void
    {
        $ids = array_values(array_unique(array_map('intval', $lookIds)));
        $pdo = Database::connection();
        $ownsTx = !$pdo->inTransaction();
        if ($ownsTx) {
            $pdo->beginTransaction();
        }
        try {
            $pdo->prepare('DELETE FROM look_products WHERE product_id = :p')->execute(['p' => $productId]);
            if ($ids !== []) {
                $placeholders = implode(',', array_fill(0, count($ids), '?'));
                $check = $pdo->prepare('SELECT COUNT(*) FROM looks WHERE id IN (' . $placeholders . ')');
                $check->execute($ids);
                if ((int) $check->fetchColumn() !== count($ids)) {
                    throw \App\Core\HttpException::badRequest('invalid_look_id', ['look_ids' => $ids]);
                }
                $insert = $pdo->prepare('INSERT IGNORE INTO look_products (product_id, look_id) VALUES (:p, :l)');
                foreach ($ids as $lid) {
                    $insert->execute(['p' => $productId, 'l' => $lid]);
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
     * @return array<int, array<int>> product_id => look ids
     */
    public static function lookIdsForProducts(array $productIds): array
    {
        $ids = array_values(array_unique(array_map('intval', $productIds)));
        $out = array_fill_keys($ids, []);
        if ($ids === []) {
            return $out;
        }
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $stmt = Database::connection()->prepare(
            'SELECT product_id, look_id FROM look_products WHERE product_id IN (' . $placeholders . ') ORDER BY product_id ASC, look_id ASC'
        );
        $stmt->execute($ids);
        foreach ($stmt->fetchAll(\PDO::FETCH_ASSOC) as $row) {
            $out[(int) $row['product_id']][] = (int) $row['look_id'];
        }
        return $out;
    }
}