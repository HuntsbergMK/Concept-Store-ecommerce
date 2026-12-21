<?php
/**
 * Image upload service: validates $_FILES uploads (finfo MIME whitelist,
 * size cap, safe generated filenames) into api/public/uploads/{subdir}.
 * delete() removes files by web-relative path with a realpath traversal guard.
 * NEVER trusts client-supplied filenames.
 */
declare(strict_types=1);

namespace App\Services;

class UploadService
{
    private const ALLOWED = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];

    private const MAX_BYTES = 5 * 1024 * 1024; // 5MB

    /**
     * Validate and store one uploaded file; returns ['path','mime','ext'].
     *
     * @param array<string, mixed> $file one $_FILES entry
     * @return array{path: string, mime: string, ext: string}
     * @throws \RuntimeException on any validation or move failure
     */
    public function handle(array $file, string $subdir = 'products'): array
    {
        if (!is_uploaded_file($file['tmp_name'] ?? '') || (($file['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK)) {
            throw new \RuntimeException('upload_invalid');
        }

        $size = (int) ($file['size'] ?? 0);
        if ($size <= 0 || $size > self::MAX_BYTES) {
            throw new \RuntimeException('upload_too_large');
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime  = (string) $finfo->file($file['tmp_name']);
        if (!isset(self::ALLOWED[$mime])) {
            throw new \RuntimeException('mime_rejected');
        }
        $ext = self::ALLOWED[$mime];

        if (!preg_match('/^[a-z0-9_-]{1,40}$/i', $subdir)) {
            throw new \RuntimeException('invalid_subdir');
        }

        $name = date('Ymd') . '_' . bin2hex(random_bytes(8)) . '.' . $ext;
        $root = dirname(__DIR__, 2) . '/public/uploads/' . $subdir;
        if (!is_dir($root)) {
            @mkdir($root, 0775, true);
        }

        $dest = $root . '/' . $name;
        if (!move_uploaded_file($file['tmp_name'], $dest)) {
            throw new \RuntimeException('move_failed');
        }

        return ['path' => 'uploads/' . $subdir . '/' . $name, 'mime' => $mime, 'ext' => $ext];
    }

    /**
     * Safely delete an uploaded file by web-relative path (e.g. 'uploads/products/xxx.jpg').
     * Returns false (never throws) when the path is invalid or outside public/uploads/.
     */
    public function delete(string $webPath): bool
    {
        $root = dirname(__DIR__, 2) . '/public/uploads/';
        $rel  = ltrim(str_replace('\\', '/', $webPath), '/');
        if (strpos($rel, 'uploads/') !== 0) {
            return false;
        }
        $rel = substr($rel, strlen('uploads/'));
        if ($rel === '' || strpos($rel, '/') === false) {
            return false;
        }

        $realRoot = realpath($root);
        if ($realRoot === false) {
            return false;
        }
        $realFile = realpath($root . '/' . $rel);
        if ($realFile === false) {
            return false;
        }
        $realRoot = str_replace('\\', '/', $realRoot);
        $realFile = str_replace('\\', '/', $realFile);
        if (strpos($realFile, rtrim($realRoot, '/') . '/') !== 0) {
            return false; // traversal guard: must stay inside public/uploads/
        }

        return @unlink($realFile);
    }
}