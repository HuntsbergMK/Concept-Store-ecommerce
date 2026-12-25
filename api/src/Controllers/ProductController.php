<?php
/**
 * Storefront product endpoints (public JSON).
 * GET /api/products            list/search (q, category, page, per_page)
 * GET /api/products/{id}       detail incl. variants + images
 * GET /api/products/slug/{slug} detail by slug
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Product;
use App\Models\LookProduct;
use App\Models\ProductCollection;
use App\Models\ProductImage;
use App\Models\ProductVariant;

class ProductController
{
    public function index(array $params): void
    {
        $q        = (string) Request::query('q', '');
        $category = (int) Request::query('category', '0');
        $collection = (int) Request::query('collection_id', '0');
        $look       = (int) Request::query('look_id', '0');
        $page     = max(1, (int) Request::query('page', '1'));
        $perPage  = max(1, min(60, (int) Request::query('per_page', '24')));
        $onlyNew  = Request::query('new', '0') !== '0';

        $result = Product::search($q, $category > 0 ? $category : null, $page, $perPage, false, $onlyNew, $collection > 0 ? $collection : null, $look > 0 ? $look : null);

        $itemIds = array_map(static fn (array $r): int => (int) $r['id'], $result['items']);
        $collMap = ProductCollection::collectionIdsForProducts($itemIds);
        $lookMap = LookProduct::lookIdsForProducts($itemIds);

        // Faceted counts: how many products each category/collection/look would
        // match if it were selected ON TOP of the other active filters (q,
        // collection, look, new). Lets storefront dropdowns show live counts.
        $counts = Product::facetCounts($q, $category, $collection, $look, $onlyNew);

        Response::json([
            'items'    => array_map(
                static fn (array $row): array => array_merge(
                    self::summarize($row),
                    [
                        'collections' => $collMap[(int) $row['id']] ?? [],
                        'looks'       => $lookMap[(int) $row['id']] ?? [],
                    ]
                ),
                $result['items']
            ),
            'page'     => $page,
            'per_page' => $perPage,
            'total'    => $result['total'],
            'pages'    => (int) ceil($result['total'] / $perPage),
            'counts'   => $counts,
        ]);
    }

    public function show(array $params): void
    {
        $id = (int) $params['id'];
        $product = Product::find($id);
        if ($product === null || (int) $product['is_active'] !== 1) {
            throw HttpException::notFound('product_not_found');
        }
        Response::json($this->detail($product));
    }

    public function showBySlug(array $params): void
    {
        $product = Product::findBySlug((string) $params['slug']);
        if ($product === null || (int) $product['is_active'] !== 1) {
            throw HttpException::notFound('product_not_found');
        }
        Response::json($this->detail($product));
    }

    /** @param array<string, mixed> $product */
    private function detail(array $product): array
    {
        $product['variants'] = array_map(static fn (array $v): array => [
            'id'          => (int) $v['id'],
            'name'        => (string) $v['name'],
            'sku'         => (string) $v['sku'],
            'price_minor' => (int) $v['price'],
            'stock'       => (int) $v['stock'],
            'is_active'   => (int) $v['is_active'] === 1,
            'attributes'  => $v['attributes'] !== null ? json_decode((string) $v['attributes'], true) : null,
        ], ProductVariant::forProduct((int) $product['id']));

        $product['images'] = array_map(static fn (array $i): array => [
            'id'     => (int) $i['id'],
            'path'   => (string) $i['path'],
            'alt'    => (string) ($i['alt'] ?? ''),
            'sort_order' => (int) $i['sort_order'],
        ], ProductImage::forProduct((int) $product['id']));

        // Prices stay MINOR units; main price = cheapest active variant.
        $prices = array_map(static fn (array $v): int => (int) $v['price'], $product['variants']);
        $product['min_price_minor'] = $prices === [] ? 0 : min($prices);
        unset($product['description']);
        $product['description_html'] = (string) $product['description'];

        return $product;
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