<?php
/**
 * Admin lookbook CRUD.
 * GET/POST /api/admin/looks, PUT/DELETE /api/admin/looks/{id}
 * POST /api/admin/looks/{id}/image (multipart cover upload)
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Look;
use App\Services\UploadService;

class AdminLookController
{
    public function index(array $params): void
    {
        Response::json(['looks' => Look::all('sort_order ASC, id ASC')]);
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

        $id = Look::insert([
            'name'       => $name,
            'slug'       => $slug,
            'caption'    => (string) ($body['caption'] ?? '') ?: null,
            'image_path' => $this->normalizeImagePath($body['image_path'] ?? null),
            'is_active'  => (int) ($body['is_active'] ?? 1),
            'sort_order' => (int) ($body['sort_order'] ?? 0),
        ]);
        Response::json(['look' => Look::find($id)], 201);
    }

    public function update(array $params): void
    {
        $id = (int) $params['id'];
        if (Look::find($id) === null) {
            throw HttpException::notFound('look_not_found');
        }
        $body = Request::body();
        $fields = [];
        foreach (['name', 'caption'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = (string) $body[$f];
            }
        }
        if (array_key_exists('slug', $body)) {
            $slug = strtolower(trim((string) $body['slug']));
            $existing = Look::findBySlug($slug);
            if ($existing !== null && (int) $existing['id'] !== $id) {
                throw HttpException::badRequest('slug_taken');
            }
            $fields['slug'] = $slug;
        }
        if (array_key_exists('image_path', $body)) {
            $fields['image_path'] = $this->normalizeImagePath($body['image_path']);
        }
        foreach (['is_active', 'sort_order'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = (int) $body[$f];
            }
        }
        if ($fields !== []) {
            Look::update($id, $fields);
        }
        Response::json(['look' => Look::find($id)]);
    }

    public function destroy(array $params): void
    {
        $id = (int) $params['id'];
        if (Look::find($id) === null) {
            throw HttpException::notFound('look_not_found');
        }
        Look::delete($id); // look_products cascades via FK
        Response::json(['deleted' => true, 'id' => $id]);
    }

    /**
     * Multipart upload of the look cover image (field: image).
     * Stores via UploadService into uploads/looks and points the
     * look's image_path at it, replacing any previous cover.
     */
    public function uploadImage(array $params): void
    {
        $id = (int) $params['id'];
        $look = Look::find($id);
        if ($look === null) {
            throw HttpException::notFound('look_not_found');
        }
        if (!isset($_FILES['image']) || (int) ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw HttpException::badRequest('image_required');
        }
        $upload = new UploadService();
        try {
            $result = $upload->handle($_FILES['image'], 'looks');
        } catch (\RuntimeException $e) {
            throw new HttpException(400, $e->getMessage());
        }
        $old = $look['image_path'];
        Look::update($id, ['image_path' => $result['path']]);
        if (is_string($old) && $old !== '') {
            $upload->delete($old);
        }
        Response::json(['look' => Look::find($id)]);
    }

    private function uniqueSlug(string $name): string
    {
        $base = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', $name), '-'));
        $base = $base === '' ? 'look' : $base;
        $slug = $base;
        $n = 1;
        while (Look::findBySlug($slug) !== null) {
            $slug = $base . '-' . (++$n);
        }
        return $slug;
    }

    /**
     * Accept only a relative uploads/ path produced by UploadService
     * (uploads/<subdir>/<file>.<ext>). Rejects absolute paths, parent
     * traversal, and any scheme — admins cannot point looks at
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