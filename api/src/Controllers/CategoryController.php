<?php
/**
 * Category endpoints: GET /api/categories (active tree), GET /api/categories/{slug}.
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Response;
use App\Models\Category;
use App\Models\Product;

class CategoryController
{
    public function index(array $params): void
    {
        $rows = Category::activeTree();
        Response::json(array_map(static fn (array $c): array => [
            'id'          => (int) $c['id'],
            'parent_id'   => $c['parent_id'] !== null ? (int) $c['parent_id'] : null,
            'name'        => (string) $c['name'],
            'slug'        => (string) $c['slug'],
            'description' => (string) ($c['description'] ?? ''),
            'image_path'  => isset($c['image_path']) ? (string) $c['image_path'] : null,
            'product_count' => Product::count('category_id = :cid AND is_active = 1', ['cid' => (int) $c['id']]),
        ], $rows));
    }

    public function show(array $params): void
    {
        $category = Category::findBySlug((string) $params['slug']);
        if ($category === null || (int) $category['is_active'] !== 1) {
            throw HttpException::notFound('category_not_found');
        }
        $products = Product::search('', (int) $category['id'], 1, 60);
        Response::json([
            'category' => [
                'id'    => (int) $category['id'],
                'name'  => (string) $category['name'],
                'slug'  => (string) $category['slug'],
            ],
            'products' => $products['items'],
            'total'    => $products['total'],
        ]);
    }
}