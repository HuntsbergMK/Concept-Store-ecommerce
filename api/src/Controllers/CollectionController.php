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
        Response::json(['collections' => Collection::activeList()]);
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