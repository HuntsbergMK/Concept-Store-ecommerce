<?php
/**
 * Admin product CRUD (require_admin middleware on all routes).
 * GET    /api/admin/products            list incl. inactive
 * POST   /api/admin/products            create (name, slug, category_id, variants[])
 * GET    /api/admin/products/{id}       detail with variants + images
 * PUT    /api/admin/products/{id}       update fields + variants (upsert by sku)
 * DELETE /api/admin/products/{id}       soft-delete (is_active = 0)
 * POST   /api/admin/products/{id}/images   multipart upload (field: images[])
 * DELETE /api/admin/images/{id}          delete image + file
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Product;
use App\Models\LookProduct;
use App\Models\ProductCollection;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Services\UploadService;

class AdminProductController
{
    public function index(array $params): void
    {
        $result = Product::search((string) Request::query('q', ''), (int) Request::query('category', '0') ?: null, 1, 200, true);
        Response::json(['items' => $result['items'], 'total' => $result['total']]);
    }

    public function store(array $params): void
    {
        $body = Request::body();
        $name = trim((string) ($body['name'] ?? ''));
        if ($name === '' || strlen($name) > 200) {
            throw HttpException::badRequest('name_required');
        }
        $slug = $this->uniqueSlug((string) ($body['slug'] ?? '') !== '' ? (string) $body['slug'] : $this->slugify($name));

        $variants = $this->normalizeVariants($body['variants'] ?? []);
        if ($variants === []) {
            throw HttpException::badRequest('at_least_one_variant_required');
        }

        $collectionIds = $this->normalizeCollectionIds($body['collection_ids'] ?? []);
        $lookIds = $this->normalizeLookIds($body['look_ids'] ?? []);

        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            $productId = Product::insert([
                'category_id'       => isset($body['category_id']) && $body['category_id'] !== null ? (int) $body['category_id'] : null,
                'name'              => $name,
                'slug'              => $slug,
                'sku'               => (string) ($body['sku'] ?? '') ?: null,
                'short_description' => (string) ($body['short_description'] ?? ''),
                'description'       => (string) ($body['description'] ?? ''),
                'is_active'         => (int) ($body['is_active'] ?? 1),
                'is_featured'       => (int) ($body['is_featured'] ?? 0),
                'is_new'            => (int) ($body['is_new'] ?? 0),
            ]);

            foreach ($variants as $v) {
                ProductVariant::insert([
                    'product_id' => $productId,
                    'name'       => $v['name'],
                    'sku'        => $this->uniqueVariantSku($v['sku']),
                    'price'      => $v['price'],
                    'stock'      => $v['stock'],
                    'is_active'  => 1,
                    'attributes' => $v['attributes'] !== null ? json_encode($v['attributes']) : null,
                ]);
            }
            if ($collectionIds !== []) {
                ProductCollection::setForProduct($productId, $collectionIds);
            }
            if ($lookIds !== []) {
                LookProduct::setForProduct($productId, $lookIds);
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        Response::json(['product' => Product::find($productId), 'variants' => ProductVariant::forProduct($productId)], 201);
    }

    public function show(array $params): void
    {
        $product = Product::find((int) $params['id']);
        if ($product === null) {
            throw HttpException::notFound('product_not_found');
        }
        $product['variants'] = ProductVariant::forProduct((int) $product['id']);
        $product['images'] = ProductImage::forProduct((int) $product['id']);
        $product['collection_ids'] = ProductCollection::forIds((int) $product['id']);
        $product['look_ids'] = LookProduct::forIds((int) $product['id']);
        Response::json(['product' => $product]);
    }

    public function update(array $params): void
    {
        $id = (int) $params['id'];
        $product = Product::find($id);
        if ($product === null) {
            throw HttpException::notFound('product_not_found');
        }

        $body = Request::body();
        $fields = [];
        foreach (['name', 'slug', 'sku', 'short_description', 'description'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = (string) $body[$f];
            }
        }
        foreach (['category_id' => 'category_id', 'is_active', 'is_featured', 'is_new'] as $k) {
            if (array_key_exists($k, $body)) {
                $fields[$k] = $body[$k] === null ? null : (int) $body[$k];
            }
        }
        if (isset($fields['slug'])) {
            $fields['slug'] = $this->uniqueSlug($fields['slug'], $id);
        }
        if ($fields !== []) {
            Product::update($id, $fields);
        }

        // Variants: upsert by sku; delete skus no longer present.
        if (isset($body['variants']) && is_array($body['variants'])) {
            $variants = $this->normalizeVariants($body['variants']);
            $pdo = Database::connection();
            $pdo->beginTransaction();
            try {
                $existing = [];
                foreach (ProductVariant::forProduct($id) as $row) {
                    $existing[(string) $row['sku']] = (int) $row['id'];
                }
                foreach ($variants as $v) {
                    if (isset($existing[$v['sku']])) {
                        ProductVariant::update($existing[$v['sku']], [
                            'name'       => $v['name'],
                            'price'      => $v['price'],
                            'stock'      => $v['stock'],
                            'attributes' => $v['attributes'] !== null ? json_encode($v['attributes']) : null,
                        ]);
                        unset($existing[$v['sku']]);
                    } else {
                        ProductVariant::insert([
                            'product_id' => $id,
                            'name'       => $v['name'],
                            'sku'        => $this->uniqueVariantSku($v['sku']),
                            'price'      => $v['price'],
                            'stock'      => $v['stock'],
                            'is_active'  => 1,
                            'attributes' => $v['attributes'] !== null ? json_encode($v['attributes']) : null,
                        ]);
                    }
                }
                foreach (array_keys($existing) as $sku) {
                    $stmt = $pdo->prepare('DELETE FROM product_variants WHERE sku = :s');
                    $stmt->execute(['s' => $sku]);
                }
                $pdo->commit();
            } catch (\Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }
        }

        // Collection links: sync only when the key is present.
        if (array_key_exists('collection_ids', $body)) {
            ProductCollection::setForProduct($id, $this->normalizeCollectionIds($body['collection_ids']));
        }

        // Look links: sync only when the key is present.
        if (array_key_exists('look_ids', $body)) {
            LookProduct::setForProduct($id, $this->normalizeLookIds($body['look_ids']));
        }

        Response::json(['product' => Product::find($id), 'variants' => ProductVariant::forProduct($id)]);
    }

    public function destroy(array $params): void
    {
        $id = (int) $params['id'];
        if (Product::find($id) === null) {
            throw HttpException::notFound('product_not_found');
        }
        Product::update($id, ['is_active' => 0]); // soft delete: keeps order history intact
        Response::json(['deleted' => true, 'id' => $id]);
    }

    public function uploadImages(array $params): void
    {
        $id = (int) $params['id'];
        if (Product::find($id) === null) {
            throw HttpException::notFound('product_not_found');
        }
        if (!isset($_FILES['images']) || !is_array($_FILES['images']['name'])) {
            throw HttpException::badRequest('images_field_required');
        }

        $upload = new UploadService();
        $saved = [];
        $count = count($_FILES['images']['name']);
        for ($i = 0; $i < $count; $i++) {
            $file = [
                'name'     => $_FILES['images']['name'][$i],
                'tmp_name' => $_FILES['images']['tmp_name'][$i],
                'error'    => $_FILES['images']['error'][$i],
                'size'     => $_FILES['images']['size'][$i],
            ];
            if ((int) $file['error'] !== UPLOAD_ERR_OK) {
                continue;
            }
            try {
                $res = $upload->handle($file, 'products');
                $imageId = ProductImage::insert([
                    'product_id' => $id,
                    'path'       => $res['path'],
                    'alt'        => (string) $file['name'],
                    'sort_order' => count($saved),
                ]);
                $saved[] = ['id' => $imageId, 'path' => $res['path']];
            } catch (\RuntimeException $e) {
                // skip invalid files, report at the end
                error_log('[api] image skipped: ' . $e->getMessage());
            }
        }
        if ($saved === []) {
            throw HttpException::badRequest('no_valid_images');
        }
        Response::json(['images' => $saved], 201);
    }

    public function deleteImage(array $params): void
    {
        $id = (int) $params['id'];
        $stmt = Database::connection()->prepare('SELECT * FROM product_images WHERE id = :id LIMIT 1');
        $stmt->execute(['id' => $id]);
        $image = $stmt->fetch();
        if (!is_array($image)) {
            throw HttpException::notFound('image_not_found');
        }
        (new UploadService())->delete((string) $image['path']);
        ProductImage::delete($id);
        Response::json(['deleted' => true, 'id' => $id]);
    }

    public function reorderImages(array $params): void
    {
        $id = (int) $params['id'];
        if (Product::find($id) === null) {
            throw HttpException::notFound('product_not_found');
        }
        $body = Request::body();
        $order = $body['order'] ?? [];
        if (!is_array($order)) {
            throw HttpException::badRequest('order_must_be_array');
        }
        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            foreach ($order as $sortOrder => $imageId) {
                $stmt = $pdo->prepare('UPDATE product_images SET sort_order = :sort WHERE id = :id AND product_id = :pid');
                $stmt->execute(['sort' => $sortOrder, 'id' => $imageId, 'pid' => $id]);
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
        Response::json(['reordered' => true]);
    }

    public function setPrimaryImage(array $params): void
    {
        $id = (int) $params['id'];
        $imageId = (int) $params['imageId'];
        if (Product::find($id) === null) {
            throw HttpException::notFound('product_not_found');
        }
        $stmt = Database::connection()->prepare('SELECT * FROM product_images WHERE id = :id AND product_id = :pid LIMIT 1');
        $stmt->execute(['id' => $imageId, 'pid' => $id]);
        $image = $stmt->fetch();
        if (!is_array($image)) {
            throw HttpException::notFound('image_not_found');
        }
        // Set this image as primary and clear other primaries
        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            // Clear all primary flags for this product
            $pdo->prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = :pid')->execute(['pid' => $id]);
            // Set this image as primary
            $pdo->prepare('UPDATE product_images SET is_primary = 1, sort_order = 0 WHERE id = :iid')->execute(['iid' => $imageId]);
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
        Response::json(['set_primary' => true, 'image_id' => $imageId]);
    }

    /**
     * Normalize collection_ids input to a list of positive ints.
     *
     * @return array<int>
     */
    private function normalizeCollectionIds(mixed $input): array
    {
        if ($input === null || $input === []) {
            return [];
        }
        if (!is_array($input)) {
            throw HttpException::badRequest('invalid_collection_ids');
        }
        $out = [];
        foreach ($input as $cid) {
            $cid = (int) $cid;
            if ($cid <= 0) {
                throw HttpException::badRequest('invalid_collection_ids');
            }
            $out[] = $cid;
        }
        return array_values(array_unique($out));
    }

    /**
     * Normalize look_ids input to a list of positive ints.
     *
     * @return array<int>
     */
    private function normalizeLookIds(mixed $input): array
    {
        if ($input === null || $input === []) {
            return [];
        }
        if (!is_array($input)) {
            throw HttpException::badRequest('invalid_look_ids');
        }
        $out = [];
        foreach ($input as $lid) {
            $lid = (int) $lid;
            if ($lid <= 0) {
                throw HttpException::badRequest('invalid_look_ids');
            }
            $out[] = $lid;
        }
        return array_values(array_unique($out));
    }

    /**
     * Validate + normalize variant input: name, sku, price (MINOR units int), stock.
     *
     * @return array<int, array{name:string, sku:string, price:int, stock:int, attributes:mixed}>
     */
    private function normalizeVariants(mixed $input): array
    {
        if (!is_array($input) || $input === []) {
            return [];
        }
        $out = [];
        foreach ($input as $v) {
            if (!is_array($v)) {
                continue;
            }
            $name = trim((string) ($v['name'] ?? ''));
            $sku = trim((string) ($v['sku'] ?? ''));
            $price = (int) ($v['price'] ?? -1);
            $stock = (int) ($v['stock'] ?? 0);
            if ($name === '' || $sku === '' || $price < 0 || $stock < 0) {
                throw HttpException::badRequest('invalid_variant', ['variant' => $v]);
            }
            $out[] = [
                'name'       => $name,
                'sku'        => $sku,
                'price'      => $price,
                'stock'      => $stock,
                'attributes' => $v['attributes'] ?? null,
            ];
        }
        return $out;
    }

    private function slugify(string $text): string
    {
        $slug = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', $text), '-'));
        return $slug === '' ? 'product-' . bin2hex(random_bytes(3)) : $slug;
    }

    private function uniqueSlug(string $slug, ?int $excludeId = null): string
    {
        $base = $slug;
        $n = 1;
        while (true) {
            $stmt = Database::connection()->prepare(
                'SELECT id FROM products WHERE slug = :s' . ($excludeId !== null ? ' AND id != :eid' : '') . ' LIMIT 1'
            );
            $stmt->execute($excludeId !== null ? ['s' => $slug, 'eid' => $excludeId] : ['s' => $slug]);
            if ($stmt->fetch() === false) {
                return $slug;
            }
            $slug = $base . '-' . (++$n);
        }
    }

    private function uniqueVariantSku(string $sku): string
    {
        $base = $sku;
        $n = 1;
        while (true) {
            $stmt = Database::connection()->prepare('SELECT id FROM product_variants WHERE sku = :s LIMIT 1');
            $stmt->execute(['s' => $sku]);
            if ($stmt->fetch() === false) {
                return $sku;
            }
            $sku = $base . '-' . (++$n);
        }
    }
}