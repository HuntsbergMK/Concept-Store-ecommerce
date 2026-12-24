<?php
/**
 * Admin brands CRUD.
 * GET/POST /api/admin/brands, PUT/DELETE /api/admin/brands/{id}
 * POST /api/admin/brands/{id}/image (multipart picture upload)
 * POST /api/admin/brands/{id}/logo  (multipart logo upload)
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Brand;
use App\Services\UploadService;

class AdminBrandController
{
    public function index(array $params): void
    {
        Response::json(['brands' => Brand::all('sort_order ASC, id ASC')]);
    }

    public function store(array $params): void
    {
        $body = Request::body();
        $name = trim((string) ($body['name'] ?? ''));
        if ($name === '' || strlen($name) > 140) {
            throw HttpException::badRequest('name_required');
        }
        $slug = isset($body['slug']) && trim((string) $body['slug']) !== ''
            ? $this->uniqueSlug((string) $body['slug'])
            : $this->uniqueSlug($name);

        $id = Brand::insert([
            'name'        => $name,
            'slug'        => $slug,
            'logo_path'   => $this->normalizeImagePath($body['logo_path'] ?? null),
            'image_path'  => $this->normalizeImagePath($body['image_path'] ?? null),
            'description' => (string) ($body['description'] ?? '') ?: null,
            'is_active'   => (int) ($body['is_active'] ?? 1),
            'sort_order'  => (int) ($body['sort_order'] ?? 0),
        ]);
        Response::json(['brand' => Brand::find($id)], 201);
    }

    public function update(array $params): void
    {
        $id = (int) $params['id'];
        if (Brand::find($id) === null) {
            throw HttpException::notFound('brand_not_found');
        }
        $body = Request::body();
        $fields = [];
        foreach (['name', 'description'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = (string) $body[$f];
            }
        }
        if (array_key_exists('slug', $body)) {
            $slug = strtolower(trim((string) $body['slug']));
            $existing = Brand::findBySlug($slug);
            if ($existing !== null && (int) $existing['id'] !== $id) {
                throw HttpException::badRequest('slug_taken');
            }
            $fields['slug'] = $slug;
        }
        foreach (['logo_path', 'image_path'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = $this->normalizeImagePath($body[$f]);
            }
        }
        foreach (['is_active', 'sort_order'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = (int) $body[$f];
            }
        }
        if ($fields !== []) {
            Brand::update($id, $fields);
        }
        Response::json(['brand' => Brand::find($id)]);
    }

    public function destroy(array $params): void
    {
        $id = (int) $params['id'];
        if (Brand::find($id) === null) {
            throw HttpException::notFound('brand_not_found');
        }
        Brand::delete($id);
        Response::json(['deleted' => true, 'id' => $id]);
    }

    /**
     * Multipart upload of the brand picture (field: image).
     * Stores via UploadService into uploads/brands and points the
     * brand's image_path at it, replacing any previous picture.
     */
    public function uploadImage(array $params): void
    {
        $id = (int) $params['id'];
        $brand = Brand::find($id);
        if ($brand === null) {
            throw HttpException::notFound('brand_not_found');
        }
        if (!isset($_FILES['image']) || (int) ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw HttpException::badRequest('image_required');
        }
        $upload = new UploadService();
        try {
            $result = $upload->handle($_FILES['image'], 'brands');
        } catch (\RuntimeException $e) {
            throw new HttpException(400, $e->getMessage());
        }
        $old = $brand['image_path'];
        Brand::update($id, ['image_path' => $result['path']]);
        if (is_string($old) && $old !== '') {
            $upload->delete($old);
        }
        Response::json(['brand' => Brand::find($id)]);
    }

    /**
     * Multipart upload of the brand logo (field: image).
     * Stores via UploadService into uploads/brand-logos and points the
     * brand's logo_path at it, replacing any previous logo.
     */
    public function uploadLogo(array $params): void
    {
        $id = (int) $params['id'];
        $brand = Brand::find($id);
        if ($brand === null) {
            throw HttpException::notFound('brand_not_found');
        }
        if (!isset($_FILES['image']) || (int) ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw HttpException::badRequest('image_required');
        }
        $upload = new UploadService();
        try {
            $result = $upload->handle($_FILES['image'], 'brand-logos');
        } catch (\RuntimeException $e) {
            throw new HttpException(400, $e->getMessage());
        }
        $old = $brand['logo_path'];
        Brand::update($id, ['logo_path' => $result['path']]);
        if (is_string($old) && $old !== '') {
            $upload->delete($old);
        }
        Response::json(['brand' => Brand::find($id)]);
    }

    private function uniqueSlug(string $name): string
    {
        $base = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', $name), '-'));
        $base = $base === '' ? 'brand' : $base;
        $slug = $base;
        $n = 1;
        while (Brand::findBySlug($slug) !== null) {
            $slug = $base . '-' . (++$n);
        }
        return $slug;
    }

    /**
     * Accept only a relative uploads/ path produced by UploadService
     * (uploads/<subdir>/<file>.<ext>). Rejects absolute paths, parent
     * traversal, and any scheme — admins cannot point brands at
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