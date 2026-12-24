<?php
/**
 * Public brands endpoints: GET /api/brands (active list),
 * GET /api/brands/{slug} (brand detail).
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Response;
use App\Models\Brand;

class BrandsController
{
    public function index(array $params): void
    {
        $brands = Brand::activeList();
        Response::json(['brands' => $brands]);
    }

    public function show(array $params): void
    {
        $brand = Brand::findBySlug((string) $params['slug']);
        if ($brand === null || (int) $brand['is_active'] !== 1) {
            throw HttpException::notFound('brand_not_found');
        }
        Response::json(['brand' => $brand]);
    }
}