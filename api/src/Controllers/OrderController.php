<?php
/**
 * Order endpoints (guest checkout + own orders).
 * POST /api/orders           place order (rate-limited, idempotent via Idempotency-Key)
 * GET  /api/orders           list own orders (session user or guest by email)
 * GET  /api/orders/{id}      order detail + items (owner or admin)
 * POST /api/orders/{id}/cancel  cancel a 'new' order
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Middleware\Auth;
use App\Models\Order;
use App\Services\OrderService;

class OrderController
{
    public function store(array $params): void
    {
        $body = Request::body();
        $customer = [
            'customer_name'  => (string) ($body['customer_name'] ?? ''),
            'customer_email' => (string) ($body['customer_email'] ?? ''),
            'customer_phone' => (string) ($body['customer_phone'] ?? ''),
            'address_line1'  => (string) ($body['address_line1'] ?? ''),
            'address_line2'  => (string) ($body['address_line2'] ?? ''),
            'city'           => (string) ($body['city'] ?? ''),
            'postal_code'    => (string) ($body['postal_code'] ?? ''),
            'country'        => (string) ($body['country'] ?? ''),
            'country_code'   => (string) ($body['country_code'] ?? ''),
            'notes'          => (string) ($body['notes'] ?? ''),
        ];

        $paymentMethod = (string) ($body['payment_method'] ?? 'cod');
        $promoCode = isset($body['promo_code']) ? (string) $body['promo_code'] : null;
        $idempotencyKey = Request::header('Idempotency-Key');

        $order = (new OrderService())->placeFromCart($customer, $paymentMethod, $promoCode, $idempotencyKey);

        Response::json([
            'order' => (new OrderService())->withItems($order),
            'payment' => $this->paymentIntent($order, $paymentMethod),
        ], 201);
    }

    public function index(array $params): void
    {
        $user = Auth::user();
        $email = (string) Request::query('email', '');

        $pdo = \App\Core\Database::connection();
        if ($user !== null) {
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE customer_email = :e ORDER BY id DESC LIMIT 50');
            $stmt->execute(['e' => (string) $user['email']]);
        } elseif ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) !== false) {
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE customer_email = :e ORDER BY id DESC LIMIT 50');
            $stmt->execute(['e' => $email]);
        } else {
            throw HttpException::unauthorized('email_or_login_required');
        }

        Response::json(['orders' => $stmt->fetchAll()]);
    }

    public function show(array $params): void
    {
        $order = Order::find((int) $params['id']);
        if ($order === null) {
            throw HttpException::notFound('order_not_found');
        }
        $this->authorizeAccess($order);
        Response::json(['order' => (new OrderService())->withItems($order)]);
    }

    public function cancel(array $params): void
    {
        $order = Order::find((int) $params['id']);
        if ($order === null) {
            throw HttpException::notFound('order_not_found');
        }
        $this->authorizeAccess($order);

        if ((string) $order['order_status'] !== 'new') {
            throw new HttpException(409, 'order_not_cancellable', ['status' => (string) $order['order_status']]);
        }

        $stmt = \App\Core\Database::connection()->prepare(
            "UPDATE orders SET order_status = 'cancelled' WHERE id = :id AND order_status = 'new'"
        );
        $stmt->execute(['id' => (int) $order['id']]);
        if ($stmt->rowCount() === 0) {
            throw new HttpException(409, 'order_not_cancellable');
        }

        Response::json(['order' => (new OrderService())->withItems(Order::find((int) $order['id']))]);
    }

    private function authorizeAccess(array $order): void
    {
        $user = Auth::user();
        if (Auth::isAdmin()) {
            return;
        }
        $email = (string) $order['customer_email'];
        if ($user !== null && strcasecmp($email, (string) $user['email']) === 0) {
            return;
        }
        $queryEmail = (string) Request::query('email', '');
        if ($queryEmail !== '' && strcasecmp($email, $queryEmail) === 0) {
            return;
        }
        throw HttpException::forbidden('order_access_denied');
    }

    /** Create the gateway intent for a just-placed order (sandbox: pay_url). */
    private function paymentIntent(array $order, string $paymentMethod): ?array
    {
        try {
            $gateway = \App\Services\PaymentGatewayFactory::get($paymentMethod);
            if ($gateway->name() === 'cod') {
                return null;
            }
            return $gateway->createIntent(
                (string) $order['order_ref'],
                (float) $order['total'],
                (string) $order['currency'],
                ['email' => (string) $order['customer_email']]
            );
        } catch (\Throwable $e) {
            error_log('[api] payment intent failed: ' . $e->getMessage());
            return null;
        }
    }
}