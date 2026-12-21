<?php
/**
 * OrderService: checkout orchestration with stock-race protection.
 *
 * Money rule: cart/variant prices are INTEGER MINOR units; orders store
 * DECIMAL(12,2) MAIN units — divide by 100 on every order write, never
 * multiply floats.
 *
 * Stock race: inside ONE transaction every line re-reads product_variants
 * with SELECT ... FOR UPDATE and rejects (rolls back) when stock < qty.
 * Idempotency: orders.idempotency_key UNIQUE — a retried POST returns the
 * original order instead of duplicating.
 */
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\HttpException;
use App\Core\Mailer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariant;

class OrderService
{
    private const PAYMENT_METHODS = ['cod', 'sandbox'];

    public function __construct(private CartService $cart = new CartService())
    {
    }

    /**
     * Place an order from the current cart.
     *
     * @param array<string, mixed> $customer  name/email/phone/address fields
     * @param string $paymentMethod           'cod' | 'sandbox'
     * @param string|null $promoCode         optional promo code
     * @param string|null $idempotencyKey    client-supplied; UNIQUE per order
     * @return array<string, mixed> the created (or replayed) order row
     */
    public function placeFromCart(
        array $customer,
        string $paymentMethod = 'cod',
        ?string $promoCode = null,
        ?string $idempotencyKey = null
    ): array {
        if (!in_array($paymentMethod, self::PAYMENT_METHODS, true)) {
            throw HttpException::badRequest('invalid_payment_method', ['method' => $paymentMethod]);
        }

        // Idempotent replay: same key => return the original order.
        if ($idempotencyKey !== null && $idempotencyKey !== '') {
            $existing = Order::findByIdempotencyKey($idempotencyKey);
            if ($existing !== null) {
                return $existing;
            }
        }

        $required = ['customer_name', 'customer_email', 'address_line1', 'city', 'country'];
        foreach ($required as $key) {
            if (trim((string) ($customer[$key] ?? '')) === '') {
                throw HttpException::badRequest('invalid_customer', ['field' => $key]);
            }
        }
        if (filter_var((string) $customer['customer_email'], FILTER_VALIDATE_EMAIL) === false) {
            throw HttpException::badRequest('invalid_customer', ['field' => 'customer_email']);
        }

        $items = $this->cart->items();
        if ($items === []) {
            throw new HttpException(409, 'empty_cart');
        }

        $subtotalMinor = $this->cart->subtotal();

        $promo = null;
        $discountMinor = 0;
        if ($promoCode !== null && trim($promoCode) !== '') {
            $promo = (new PromoService())->validate($promoCode, $subtotalMinor);
            $discountMinor = (int) $promo['discount_minor'];
        }

        $zone = $this->matchShippingZone($customer['country_code'] ?? null);
        $shippingMinor = $this->shippingMinor($zone, $subtotalMinor - $discountMinor);

        $totalMinor = max(0, $subtotalMinor + $shippingMinor - $discountMinor);

        $orderRef = 'CS-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));

        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            $orderId = Order::insert([
                'order_ref'        => $orderRef,
                'idempotency_key'  => $idempotencyKey !== null && $idempotencyKey !== '' ? $idempotencyKey : null,
                'user_id'          => null,
                'customer_name'    => (string) $customer['customer_name'],
                'customer_email'   => (string) $customer['customer_email'],
                'customer_phone'   => isset($customer['customer_phone']) ? (string) $customer['customer_phone'] : null,
                'address_line1'    => (string) $customer['address_line1'],
                'address_line2'    => isset($customer['address_line2']) ? (string) $customer['address_line2'] : null,
                'city'             => (string) $customer['city'],
                'postal_code'      => isset($customer['postal_code']) ? (string) $customer['postal_code'] : null,
                'country'          => (string) $customer['country'],
                'country_code'     => isset($customer['country_code']) ? (string) $customer['country_code'] : null,
                'shipping_zone_id' => ($zone !== null && isset($zone['id'])) ? (int) $zone['id'] : null,
                'notes'            => isset($customer['notes']) ? (string) $customer['notes'] : null,
                'promo_code'       => $promo !== null ? $promo['code'] : null,
                'subtotal'         => round($subtotalMinor / 100, 2),
                'shipping_cost'    => round($shippingMinor / 100, 2),
                'discount'         => round($discountMinor / 100, 2),
                'total'            => round($totalMinor / 100, 2),
                'currency'         => (string) \App\Core\Config::get('STORE_CURRENCY', 'EUR'),
                'payment_method'   => $paymentMethod,
                'payment_status'   => 'pending',
                'order_status'     => 'new',
                'placed_from_ip'   => \App\Core\Request::ip(),
            ]);

            foreach ($items as $it) {
                // Stock race guard: row-lock the variant, then verify stock.
                $locked = ProductVariant::findForUpdate((int) $it['variant_id']);
                if ($locked === null || (int) $locked['stock'] < (int) $it['qty']) {
                    throw new HttpException(409, 'insufficient_stock', [
                        'variant_id' => (int) $it['variant_id'],
                        'requested'  => (int) $it['qty'],
                        'available'  => $locked === null ? 0 : (int) $locked['stock'],
                    ]);
                }

                OrderItem::insert([
                    'order_id'     => $orderId,
                    'product_id'   => (int) $it['product_id'],
                    'variant_id'   => (int) $it['variant_id'],
                    'product_name' => (string) $it['product_name'],
                    'variant_name' => (string) $it['variant_name'],
                    'sku'          => (string) $it['sku'],
                    'quantity'     => (int) $it['qty'],
                    'unit_price'   => round((int) $it['price_minor'] / 100, 2),
                    'line_total'   => round((int) $it['line_total_minor'] / 100, 2),
                ]);

                $stmt = $pdo->prepare('UPDATE product_variants SET stock = stock - ? WHERE id = ?');
                $stmt->execute([(int) $it['qty'], (int) $it['variant_id']]);
            }

            if ($promo !== null && isset($promo['id'])) {
                (new PromoService())->recordUse((int) $promo['id']);
            }

            $this->cart->clear();
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        $order = Order::find($orderId);
        if ($order !== null) {
            Mailer::orderConfirmation($order); // after commit; never fails checkout
        }
        return $order ?? [];
    }

    /** Shipping cost in minor units; free over threshold when configured. */
    private function shippingMinor(?array $zone, int $netSubtotalMinor): int
    {
        if ($zone === null || (int) $zone['is_active'] !== 1) {
            return 0;
        }
        $priceMinor = (int) round(((float) $zone['price']) * 100);
        $freeOver = $zone['free_over_minor'] ?? null;
        if ($freeOver !== null && $netSubtotalMinor >= (int) $freeOver) {
            return 0;
        }
        return $priceMinor;
    }

    /**
     * Resolve the shipping zone for a country. Exact ISO-2 match first,
     * otherwise the wildcard ('*') zone.
     *
     * @return array<string, mixed>|null
     */
    public function matchShippingZone(?string $countryCode): ?array
    {
        $pdo = Database::connection();

        $code = trim((string) $countryCode);
        if ($code !== '') {
            $stmt = $pdo->prepare(
                'SELECT * FROM shipping_zones
                 WHERE is_active = 1 AND FIND_IN_SET(:code, countries) > 0
                 ORDER BY sort_order ASC LIMIT 1'
            );
            $stmt->execute(['code' => $code]);
            $row = $stmt->fetch();
            if (is_array($row)) {
                return $row;
            }
        }

        $stmt = $pdo->prepare(
            "SELECT * FROM shipping_zones WHERE is_active = 1 AND countries = '*' ORDER BY sort_order ASC LIMIT 1"
        );
        $stmt->execute();
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    /** Attach items to an order row (admin/detail view). */
    public function withItems(array $order): array
    {
        $order['items'] = OrderItem::forOrder((int) $order['id']);
        return $order;
    }
}