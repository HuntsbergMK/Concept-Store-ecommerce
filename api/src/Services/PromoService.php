<?php
/**
 * PromoService: server-side promo code validation + discount computation.
 * All money math stays in MINOR units (ints) until an order is written.
 * Supported: percent (discount_percent of subtotal) and fixed (discount_amount,
 * minor units), each with optional min_subtotal and per-code usage cap.
 */
declare(strict_types=1);

namespace App\Services;

use App\Core\HttpException;
use App\Models\PromoCode;

class PromoService
{
    /**
     * Validate a code against a subtotal (minor units) and compute the discount.
     *
     * @return array{code:string, type:string, discount_minor:int, label:string}
     * @throws HttpException 404 unknown, 409 expired/used/min-not-met
     */
    public function validate(string $code, int $subtotalMinor): array
    {
        $code = strtoupper(trim($code));
        if ($code === '' || strlen($code) > 40) {
            throw HttpException::badRequest('invalid_promo_code');
        }

        $promo = PromoCode::findActive($code);
        if ($promo === null) {
            throw new HttpException(404, 'promo_not_found', ['code' => $code]);
        }
        if ($promo['min_subtotal_minor'] !== null && $subtotalMinor < (int) $promo['min_subtotal_minor']) {
            throw new HttpException(409, 'promo_min_subtotal_not_met', [
                'code'            => $code,
                'min_subtotal_minor' => (int) $promo['min_subtotal_minor'],
            ]);
        }

        $discount = $this->computeDiscount((string) $promo['discount_type'], (int) $promo['discount_value'], $subtotalMinor);
        if ($discount <= 0) {
            throw new HttpException(409, 'promo_no_discount');
        }

        return [
            'code'           => $code,
            'type'           => (string) $promo['discount_type'],
            'discount_minor' => $discount,
            'label'          => (string) ($promo['name'] ?? $code),
        ];
    }

    /** Discount in minor units, never exceeding the subtotal. */
    public function computeDiscount(string $type, int $value, int $subtotalMinor): int
    {
        if ($type === 'percent') {
            $value = max(0, min(100, $value));
            return (int) floor($subtotalMinor * $value / 100);
        }
        return max(0, min($value, $subtotalMinor)); // 'fixed'
    }

    /** Record one redemption (called inside the order transaction). */
    public function recordUse(int $promoId): void
    {
        PromoCode::incrementUses($promoId);
    }
}