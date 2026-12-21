<?php
/**
 * Base model: table name, find, all, paginate helper via PDO.
 */
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;

abstract class Model
{
    protected static string $table = '';
    protected static string $primaryKey = 'id';

    /** @return array<string, mixed>|null */
    public static function find(int $id): ?array
    {
        $stmt = Database::connection()->prepare(
            'SELECT * FROM ' . static::$table . ' WHERE ' . static::$primaryKey . ' = :id LIMIT 1'
        );
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    /** @return array<int, array<string, mixed>> */
    public static function all(string $orderBy = 'id ASC', ?string $where = null, array $params = []): array
    {
        $sql = 'SELECT * FROM ' . static::$table;
        if ($where !== null) {
            $sql .= ' WHERE ' . $where;
        }
        $sql .= ' ORDER BY ' . $orderBy;
        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public static function count(?string $where = null, array $params = []): int
    {
        $sql = 'SELECT COUNT(*) FROM ' . static::$table;
        if ($where !== null) {
            $sql .= ' WHERE ' . $where;
        }
        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    /**
     * Insert a row; returns the new primary key.
     *
     * @param array<string, mixed> $data column => value
     */
    public static function insert(array $data): int
    {
        $cols = array_keys($data);
        $sql = 'INSERT INTO ' . static::$table . ' (' . implode(', ', $cols) . ') VALUES (' .
            implode(', ', array_map(static fn (string $c): string => ':' . $c, $cols)) . ')';
        Database::connection()->prepare($sql)->execute($data);
        return (int) Database::connection()->lastInsertId();
    }

    /**
     * Update a row by primary key; returns affected rows.
     *
     * @param array<string, mixed> $data
     */
    public static function update(int $id, array $data): int
    {
        if ($data === []) {
            return 0;
        }
        $sets = [];
        $params = ['id' => $id];
        foreach (array_keys($data) as $col) {
            $sets[] = $col . ' = :set_' . $col;
            $params['set_' . $col] = $data[$col];
        }
        $sql = 'UPDATE ' . static::$table . ' SET ' . implode(', ', $sets) . ' WHERE ' . static::$primaryKey . ' = :id';
        return Database::connection()->prepare($sql)->execute($params) ? 1 : 0;
    }

    public static function delete(int $id): int
    {
        $stmt = Database::connection()->prepare('DELETE FROM ' . static::$table . ' WHERE ' . static::$primaryKey . ' = :id');
        $stmt->execute(['id' => $id]);
        return $stmt->rowCount();
    }
}