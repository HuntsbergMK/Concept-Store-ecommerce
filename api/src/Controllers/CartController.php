<?php
/**
 * Cart endpoints (session-based).
 * GET    /api/cart          current cart summary (prices in MINOR units)
 * POST   /api/cart          add item {variant_id, qty}
 * PATCH  /api/cart          set qty {variant_id, qty}
 * DELETE /api/cart/{variant_id}  remove line
 * POST   /api/cart/promo    validate promo {code} (no order yet)
 * DELETE /api/cart/promo    clear promo
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Csrf;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Services\CartService;
use App\Services\PromoService;

class CartController
{
    private const PROMO_KEY = 'cart_p…code';

    public function index(array $params): void
    {
        Response::json($this->payload());
    }

    public function add(array $params): void
    {
        $body = Request::body();
        $variantId = (int) ($body['variant_id'] ?? 0);
        $qty = (int) ($body['qty'] ?? 1);
        if ($variantId <= 0) {
            throw HttpException::badRequest('variant_id_required');
        }
        (new CartService())->add($variantId, $qty);
        Response::json($this->payload(), 201);
    }

    public function setQty(array $params): void
    {
        $body = Request::body();
        $variantId = (int) ($body['variant_id'] ?? 0);
        $qty = (int) ($body['qty'] ?? 0);
        if ($variantId <= 0) {
            throw HttpException::badRequest('variant_id_required');
        }
        (new CartService())->setQty($variantId, $qty);
        Response::json($this->payload());
    }

    public function remove(array $params): void
    {
        $variantId = (int) $params['variant_id'];
        (new CartService())->remove($variantId);
        Response::json($this->payload());
    }

    public function applyPromo(array $params): void
    {
        $code = (string) Request::body()['code'] ?? '';
        $cart = new CartService();
        $result = (new PromoService())->validate($code, $cart->subtotal());
        $_SESSION[self::PROMO_KEY] = $result['code'];
        Response::json($this->payload());
    }

    public function clearPromo(array $params): void
    {
        unset($_SESSION[self::PROMO_KEY]);
        Response::json($this->payload());
    }

    /** Cart summary + applied promo discount preview. */
    private function payload(): array
    {
        $cart = new CartService();
        $summary = $cart->summary();

        $promoCode = $_SESSION[self::PROMO_KEY] ?? null;
        if (is_string($promoCode) && $promoCode !== '') {
            try {
                $promo = (new PromoService())->validate($promoCode, (int) $summary['subtotal_minor']);
                $summary['promo'] = [
                    'code'           => $promo['code'],
                    'discount_minor' => $promo['discount_minor'],
                    'label'          => $promo['label'],
                ];
                $summary['total_minor'] = max(0, (int) $summary['subtotal_minor'] - $promo['discount_minor']);
            } catch (HttpException) {
                unset($_SESSION[self::PROMO_KEY]); // stale/expired code: drop silently
            }
        } else {
            $summary['promo'] = null;
            $summary['total_minor'] = (int) $summary['subtotal_minor'];
        }

        $summary['csrf_token'] = Csrf::token();
        return $summary;
    }
}