<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\HttpException;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\ProductVariant;

/**
 * Database-backed cart. Uses a cart_token stored in $_SESSION to identify the cart,
 * but all cart items are stored in the cart_items table (not in $_SESSION).
 * This survives session restarts, works across multiple PHP workers, and is
 * trivially auditable.
 */
final class CartService
{
    public const MAX_QTY_PER_LINE = 99;

    /**
     * Get or create a cart token for this session.
     * The token is a random 64-char hex string stored in $_SESSION['cart_token'].
     */
    public function cartToken(): string
    {
        if (empty($_SESSION['cart_token']) || !preg_match('/^[a-f0-9]{64}$/', $_SESSION['cart_token'])) {
            $_SESSION['cart_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['cart_token'];
    }

    /**
     * Add a variant to the cart (or increase its quantity).
     *
     * Stock race guard: the variant row is re-read FOR UPDATE inside a
     * transaction before the cart line is written, so two concurrent adds
     * can never silently overfill the line past available stock.
     * When the requested total exceeds stock the request FAILS with
     * 409 out_of_stock — it is never silently clamped.
     */
    public function add(int $variantId, int $qty): array
    {
        if ($qty < 1) {
            throw new HttpException(422, 'invalid_quantity', ['min' => 1]);
        }

        $token = $this->cartToken();
        $pdo = \App\Core\Database::connection();
        $pdo->beginTransaction();
        try {
            $variant = ProductVariant::findForUpdate($variantId);
            if ($variant === null) {
                throw new HttpException(404, 'variant_not_found');
            }
            $stock = (int) $variant['stock'];
            if ($stock <= 0) {
                throw new HttpException(409, 'out_of_stock', ['variant_id' => $variantId]);
            }

            $existing = CartItem::findByTokenAndVariant($token, $variantId);
            $currentQty = $existing ? (int) $existing['qty'] : 0;
            $newQty = $currentQty + $qty;

            if ($newQty > $stock) {
                throw new HttpException(409, 'out_of_stock', [
                    'variant_id' => $variantId,
                    'requested'  => $newQty,
                    'available'  => $stock,
                ]);
            }
            if ($newQty > self::MAX_QTY_PER_LINE) {
                throw new HttpException(422, 'quantity_limit', ['max' => self::MAX_QTY_PER_LINE]);
            }

            if ($existing) {
                CartItem::updateQty($token, $variantId, $newQty);
            } else {
                CartItem::upsert($token, $variantId, $newQty);
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        return $this->summary();
    }

    /**
     * Set the quantity of a variant in the cart. If qty <= 0, remove the line.
     * Excess past stock fails with 409 out_of_stock (never silently clamped).
     */
    public function setQty(int $variantId, int $qty): array
    {
        $token = $this->cartToken();
        if ($qty <= 0) {
            CartItem::remove($token, $variantId);
            return $this->summary();
        }

        $pdo = \App\Core\Database::connection();
        $pdo->beginTransaction();
        try {
            $variant = ProductVariant::findForUpdate($variantId);
            if ($variant === null) {
                throw new HttpException(404, 'variant_not_found');
            }
            $stock = (int) $variant['stock'];
            $newQty = max(1, $qty);
            if ($newQty > $stock) {
                throw new HttpException(409, 'out_of_stock', [
                    'variant_id' => $variantId,
                    'requested'  => $newQty,
                    'available'  => $stock,
                ]);
            }
            if ($newQty > self::MAX_QTY_PER_LINE) {
                throw new HttpException(422, 'quantity_limit', ['max' => self::MAX_QTY_PER_LINE]);
            }
            CartItem::updateQty($token, $variantId, $newQty);
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        return $this->summary();
    }

    /**
     * Remove a variant from the cart.
     */
    public function remove(int $variantId): array
    {
        CartItem::remove($this->cartToken(), $variantId);
        return $this->summary();
    }

    /**
     * Clear the entire cart.
     */
    public function clear(): void
    {
        CartItem::clear($this->cartToken());
    }

    /**
     * Cart line items joined with product + variant data.
     */
    public function items(): array
    {
        $token = $this->cartToken();
        $rows = CartItem::allForToken($token);
        $out = [];
        foreach ($rows as $row) {
            $variant = ProductVariant::find((int) $row['variant_id']);
            if (!$variant) {
                continue; // variant deleted — skip
            }
            $product = Product::find((int) $variant['product_id']);
            if (!$product) {
                continue;
            }
            $out[] = [
                'variant_id'        => (int) $row['variant_id'],
                'product_id'        => (int) $product['id'],
                'product_name'      => $product['name'],
                'slug'              => $product['slug'],
                'variant_name'      => $variant['name'],
                'sku'               => $variant['sku'],
                'price_minor'       => (int) $variant['price'],
                'stock'             => (int) $variant['stock'],
                'qty'               => (int) $row['qty'],
                'line_total_minor'  => (int) $variant['price'] * (int) $row['qty'],
            ];
        }
        return $out;
    }

    /**
     * Cart summary: items + counts + subtotal.
     */
    public function summary(): array
    {
        $items = $this->items();
        return [
            'items'             => $items,
            'item_count'        => array_sum(array_map(static fn (array $i): int => (int) $i['qty'], $items)),
            'line_count'        => count($items),
            'subtotal_minor'    => $this->subtotal(),
            'currency'          => (string) \App\Core\Config::get('STORE_CURRENCY', 'EUR'),
        ];
    }

    /**
     * Sum of line totals in minor units (cents).
     */
    public function subtotal(): int
    {
        $sum = 0;
        foreach ($this->items() as $line) {
            $sum += (int) $line['line_total_minor'];
        }
        return $sum;
    }

    /**
     * Merge an existing guest cart into the current session's cart (after login).
     * Called by AuthController on login if a guest cart exists.
     */
    public function mergeGuestCart(string $guestToken): void
    {
        $targetToken = $this->cartToken();
        $rows = CartItem::allForToken($guestToken);
        foreach ($rows as $row) {
            $existing = CartItem::findByTokenAndVariant($targetToken, (int) $row['variant_id']);
            $newQty = ($existing ? (int) $existing['qty'] : 0) + (int) $row['qty'];
            $variant = ProductVariant::find((int) $row['variant_id']);
            $newQty = min($newQty, self::MAX_QTY_PER_LINE, (int) ($variant['stock'] ?? 1));
            CartItem::upsert($targetToken, (int) $row['variant_id'], $newQty);
        }
        CartItem::clear($guestToken);
    }
}
