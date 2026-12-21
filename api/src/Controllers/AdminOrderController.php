<?php
/**
 * Admin order management.
 * GET   /api/admin/orders             list (status filter, pagination)
 * GET   /api/admin/orders/{id}        detail with items
 * PATCH /api/admin/orders/{id}        status transitions (order_status / payment_status)
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Order;
use App\Models\OrderItem;
use App\Services\OrderService;

class AdminOrderController
{
    private const ORDER_STATUSES = ['new', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded', 'payment_failed'];
    private const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

    public function index(array $params): void
    {
        $status = (string) Request::query('status', '');
        $page = max(1, (int) Request::query('page', '1'));
        $perPage = max(1, min(100, (int) Request::query('per_page', '25')));
        $offset = ($page - 1) * $perPage;

        $where = '';
        $params2 = [];
        if ($status !== '' && in_array($status, self::ORDER_STATUSES, true)) {
            $where = ' WHERE order_status = :st';
            $params2['st'] = $status;
        }

        $countStmt = Database::connection()->prepare('SELECT COUNT(*) FROM orders' . $where);
        $countStmt->execute($params2);
        $total = (int) $countStmt->fetchColumn();

        $stmt = Database::connection()->prepare(
            'SELECT * FROM orders' . $where . ' ORDER BY id DESC LIMIT ' . $perPage . ' OFFSET ' . $offset
        );
        $stmt->execute($params2);

        Response::json([
            'orders' => $stmt->fetchAll(),
            'page' => $page,
            'per_page' => $perPage,
            'total' => $total,
            'pages' => (int) ceil($total / $perPage),
        ]);
    }

    public function show(array $params): void
    {
        $order = Order::find((int) $params['id']);
        if ($order === null) {
            throw HttpException::notFound('order_not_found');
        }
        $order['items'] = OrderItem::forOrder((int) $order['id']);
        Response::json(['order' => $order]);
    }

    public function update(array $params): void
    {
        $order = Order::find((int) $params['id']);
        if ($order === null) {
            throw HttpException::notFound('order_not_found');
        }

        $body = Request::body();
        $fields = [];
        if (isset($body['order_status'])) {
            $st = (string) $body['order_status'];
            if (!in_array($st, self::ORDER_STATUSES, true)) {
                throw HttpException::badRequest('invalid_order_status');
            }
            $fields['order_status'] = $st;
        }
        if (isset($body['payment_status'])) {
            $ps = (string) $body['payment_status'];
            if (!in_array($ps, self::PAYMENT_STATUSES, true)) {
                throw HttpException::badRequest('invalid_payment_status');
            }
            $fields['payment_status'] = $ps;
        }
        if (isset($body['tracking_number'])) {
            $fields['tracking_number'] = (string) $body['tracking_number'];
        }
        if ($fields === []) {
            throw HttpException::badRequest('no_fields');
        }

        Order::update((int) $order['id'], $fields);
        Response::json(['order' => (new OrderService())->withItems(Order::find((int) $order['id']))]);
    }
}