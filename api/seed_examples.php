<?php

declare(strict_types=1);

/**
 * Dev-only example-data seeder: placeholder images for every product,
 * collection cover + look cover, and look<->product links.
 *
 * Run from the api/ directory:  php seed_examples.php
 * Idempotent-ish: skips rows that already have an image.
 */

require __DIR__ . '/src/autoload.php';
App\Core\Config::load();
require __DIR__ . '/src/Core/Database.php';

use App\Core\Database;

const UPLOAD_ROOT = __DIR__ . '/public/uploads';

/** Deterministic pseudo-random per seed so re-runs look identical. */
function seeded(int $seed): void
{
    mt_srand($seed);
}

/**
 * Draw a soft gradient with a geometric accent, return a JPG at $path.
 */
function makeImage(string $path, int $w, int $h, int $hue, string $label): void
{
    $img = imagecreatetruecolor($w, $h);
    $dir = dirname($path);
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }

    // Vertical gradient between two analogous hues.
    $c1 = imagecolorallocate($img, ...hslToRgb($hue, 0.45, 0.88));
    $c2 = imagecolorallocate($img, ...hslToRgb(($hue + 25) % 360, 0.50, 0.72));
    for ($y = 0; $y < $h; $y++) {
        $t = $y / max(1, $h - 1);
        $r = (int) round((($c1 >> 16) & 0xFF) * (1 - $t) + (($c2 >> 16) & 0xFF) * $t);
        $g = (int) round((($c1 >> 8) & 0xFF) * (1 - $t) + (($c2 >> 8) & 0xFF) * $t);
        $b = (int) round(($c1 & 0xFF) * (1 - $t) + ($c2 & 0xFF) * $t);
        $color = imagecolorallocate($img, $r, $g, $b);
        imageline($img, 0, $y, $w, $y, $color);
    }

    // Accent: a few translucent circles (soft "product" feel).
    $accent = imagecolorallocatealpha($img, 255, 255, 255, 95);
    seeded($hue);
    for ($i = 0; $i < 5; $i++) {
        $cx = mt_rand(0, $w);
        $cy = mt_rand(0, $h);
        $rad = mt_rand((int) ($w * 0.08), (int) ($w * 0.3));
        imagefilledellipse($img, $cx, $cy, $rad * 2, $rad * 2, $accent);
    }

    // Label text in the middle.
    $text = imagecolorallocate($img, 40, 40, 48);
    $size = 5;
    $tw = (int) (imagefontwidth($size) * strlen($label));
    $th = imagefontheight($size);
    imagestring($img, $size, (int) (($w - $tw) / 2), (int) (($h - $th) / 2), $label, $text);

    imagejpeg($img, $path, 82);
    imagedestroy($img);
}

/** @return array{0:int,1:int,2:int} */
function hslToRgb(int $h, float $s, float $l): array
{
    $c = (1 - abs(2 * $l - 1)) * $s;
    $x = $c * (1 - abs((($h / 60) % 2) - 1));
    $m = $l - $c / 2;
    [$r1, $g1, $b1] = match (true) {
        $h < 60 => [$c, $x, 0],
        $h < 120 => [$x, $c, 0],
        $h < 180 => [0, $c, $x],
        $h < 240 => [0, $x, $c],
        $h < 300 => [$x, 0, $c],
        default => [$c, 0, $x],
    };
    return [(int) round(($r1 + $m) * 255), (int) round(($g1 + $m) * 255), (int) round(($b1 + $m) * 255)];
}

$db = Database::connection();

// ---------------------------------------------------------------- products
// name => [hue, short label]
$productMeta = [
    1 => ['MK-Host Concept Tee', 200, 'MKH TEE'],
    2 => ['Midnight Grid Tee', 250, 'GRID TEE'],
    3 => ['Alpha Drop #001', 340, 'ALPHA 001'],
    4 => ['Concept Hoodie — Ash', 30, 'HOODIE ASH'],
    5 => ['Concept Hoodie — Black', 220, 'HOODIE BLK'],
    6 => ['Canvas Tote Bag', 45, 'TOTE'],
    7 => ['Logo Cap — Unisex', 160, 'CAP'],
    8 => ['Holographic Sticker Pack', 280, 'STICKERS'],
    9 => ['Stoneware Mug — Sand', 25, 'MUG'],
    10 => ['Linen Throw — Oat', 40, 'THROW'],
];

$existing = $db->query('SELECT product_id, path FROM product_images')->fetchAll();
$have = [];
foreach ($existing as $row) {
    $have[(int) $row['product_id']][] = (string) $row['path'];
}

foreach ($productMeta as $id => [$name, $hue, $label]) {
    // Two images per product: primary + secondary (like products 5 and 10 already have).
    for ($n = 1; $n <= 2; $n++) {
        if (count($have[$id] ?? []) >= $n) {
            continue; // already seeded for this slot
        }
        $sub = $n === 1 ? 'products' : 'products';
        $file = date('Ymd') . '_ex' . sprintf('%02d_%02d', $id, $n) . '.jpg';
        $rel = 'uploads/' . $sub . '/' . $file;
        $abs = UPLOAD_ROOT . '/' . $sub . '/' . $file;
        makeImage($abs, 1200, 900, $hue + $n * 18, $label . ($n === 1 ? '' : ' II'));
        $alt = $name . ($n === 1 ? '' : ' — alternate view');
        $stmt = $db->prepare(
            'INSERT INTO product_images (product_id, variant_id, path, alt, is_primary, sort_order)
             VALUES (:pid, NULL, :path, :alt, :primary, :sort)'
        );
        $stmt->execute([
            'pid' => $id,
            'path' => $rel,
            'alt' => $alt,
            'primary' => $n === 1 ? 1 : 0,
            'sort' => $n,
        ]);
        echo "product {$id}: inserted {$rel}\n";
    }
    // Ensure exactly one primary exists (promote first if none).
    $db->prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = :pid')->execute(['pid' => $id]);
    $db->prepare('UPDATE product_images SET is_primary = 1 WHERE product_id = :pid ORDER BY sort_order ASC, id ASC LIMIT 1')->execute(['pid' => $id]);
}

// ---------------------------------------------------------------- collections
$covers = [
    1 => ['Autumn Objects', 25],
    2 => ['Minimal Ceramics', 200],
    3 => ['Studio Lighting', 45],
    4 => ['Everyday Carry', 160],
];
foreach ($covers as $id => [$name, $hue]) {
    $file = date('Ymd') . '_coll_' . $id . '.jpg';
    $rel = 'uploads/collections/' . $file;
    $abs = UPLOAD_ROOT . '/collections/' . $file;
    makeImage($abs, 1600, 1000, $hue, $name);
    $db->prepare('UPDATE collections SET image_path = :path WHERE id = :id')->execute(['path' => $rel, 'id' => $id]);
    echo "collection {$id}: cover {$rel}\n";
}

// ---------------------------------------------------------------- looks
$lookCovers = [
    1 => ['Quiet Morning', 200],
    2 => ['Warm Corner', 30],
    3 => ['Craft Table', 340],
    4 => ['Everyday Shelf', 160],
];
foreach ($lookCovers as $id => [$name, $hue]) {
    $file = date('Ymd') . '_look_' . $id . '.jpg';
    $rel = 'uploads/looks/' . $file;
    $abs = UPLOAD_ROOT . '/looks/' . $file;
    makeImage($abs, 1600, 1000, $hue, $name);
    $db->prepare('UPDATE looks SET image_path = :path WHERE id = :id')->execute(['path' => $rel, 'id' => $id]);
    echo "look {$id}: cover {$rel}\n";
}

// ---------------------------------------------------------------- look links
// 1 Quiet Morning: ceramics mugs/plates (9, 10) + tee (1)
// 2 Warm Corner: hoodie black (5) + cap (7) + throw (10)
// 3 Craft Table: tote (6) + stickers (8) + mug (9)
// 4 Everyday Shelf: grid tee (2) + alpha drop (3) + hoodie ash (4)
$lookLinks = [
    1 => [9, 10, 1],
    2 => [5, 7, 10],
    3 => [6, 8, 9],
    4 => [2, 3, 4],
];
foreach ($lookLinks as $lookId => $productIds) {
    foreach ($productIds as $pid) {
        $stmt = $db->prepare('INSERT IGNORE INTO look_products (look_id, product_id) VALUES (:look, :prod)');
        $stmt->execute(['look' => $lookId, 'prod' => $pid]);
    }
    echo "look {$lookId}: linked products " . implode(',', $productIds) . "\n";
}

// ---------------------------------------------------------------- summary
counts:
$counts = [
    'products' => (int) $db->query('SELECT COUNT(*) FROM products')->fetchColumn(),
    'product_images' => (int) $db->query('SELECT COUNT(*) FROM product_images')->fetchColumn(),
    'collections' => (int) $db->query('SELECT COUNT(*) FROM collections')->fetchColumn(),
    'looks' => (int) $db->query('SELECT COUNT(*) FROM looks')->fetchColumn(),
    'look_products' => (int) $db->query('SELECT COUNT(*) FROM look_products')->fetchColumn(),
];
echo "\n";
foreach ($counts as $t => $n) {
    echo "{$t}: {$n}\n";
}