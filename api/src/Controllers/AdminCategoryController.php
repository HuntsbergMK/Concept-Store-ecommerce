<?php
/**
 * Admin category + promo CRUD.
 * GET/POST /api/admin/categories, PUT/DELETE /api/admin/categories/{id}
 * GET/POST /api/admin/promos,     PUT/DELETE /api/admin/promos/{id}
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Category;
use App\Models\PromoCode;

class AdminCategoryController
{
    public function index(array $params): void
    {
        Response::json(['categories' => Category::all('sort_order ASC, id ASC')]);
    }

    public function store(array $params): void
    {
        $body = Request::body();
        $name = trim((string) ($body['name'] ?? ''));
        if ($name === '') {
            throw HttpException::badRequest('name_required');
        }
        $slug = $this->uniqueSlug($name);

        $id = Category::insert([
            'parent_id'   => isset($body['parent_id']) && $body['parent_id'] !== null ? (int) $body['parent_id'] : null,
            'name'        => $name,
            'slug'        => $slug,
            'description' => (string) ($body['description'] ?? '') ?: null,
            'image_path'  => $this->normalizeImagePath($body['image_path'] ?? null),
            'is_active'   => (int) ($body['is_active'] ?? 1),
            'sort_order'  => (int) ($body['sort_order'] ?? 0),
        ]);
        Response::json(['category' => Category::find($id)], 201);
    }

    public function update(array $params): void
    {
        $id = (int) $params['id'];
        if (Category::find($id) === null) {
            throw HttpException::notFound('category_not_found');
        }
        $body = Request::body();
        $fields = [];
        foreach (['name', 'slug', 'description'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = (string) $body[$f];
            }
        }
        if (array_key_exists('image_path', $body)) {
            $fields['image_path'] = $this->normalizeImagePath($body['image_path']);
        }
        foreach (['parent_id', 'is_active', 'sort_order'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = $body[$f] === null ? null : (int) $body[$f];
            }
        }
        if ($fields !== []) {
            Category::update($id, $fields);
        }
        Response::json(['category' => Category::find($id)]);
    }

    public function destroy(array $params): void
    {
        $id = (int) $params['id'];
        if (Category::find($id) === null) {
            throw HttpException::notFound('category_not_found');
        }
        $stmt = Database::connection()->prepare('SELECT COUNT(*) FROM products WHERE category_id = :cid');
        $stmt->execute(['cid' => $id]);
        if ((int) $stmt->fetchColumn() > 0) {
            throw new HttpException(409, 'category_has_products');
        }
        Category::delete($id);
        Response::json(['deleted' => true, 'id' => $id]);
    }

    private function uniqueSlug(string $name): string
    {
        $base = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', $name), '-'));
        $base = $base === '' ? 'category' : $base;
        $slug = $base;
        $n = 1;
        while (Category::findBySlug($slug) !== null) {
            $slug = $base . '-' . (++$n);
        }
        return $slug;
    }

    /**
     * Accept only a relative uploads/ path produced by UploadService
     * (uploads/<subdir>/<file>.<ext>). Rejects absolute paths, parent
     * traversal, and any scheme — admins cannot point categories at
     * arbitrary server files.
     */
    private function normalizeImagePath(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        $path = (string) $value;
        if (!preg_match('#^uploads/[a-z0-9_-]{1,40}/[A-Za-z0-9._-]+\.(jpe?g|png|webp)$#i', $path)) {
            throw HttpException::badRequest('invalid_image_path');
        }
        return $path;
    }
}
