<?php
/**
 * Webhook endpoints (HMAC-signed, CSRF-exempt, idempotent).
 * POST /api/webhooks/{driver}   e.g. /api/webhooks/sandbox
 *
 * Verification: X-Signature = HMAC-SHA256("{X-Timestamp}.{rawBody}", driver secret),
 * timestamp tolerance 300s. Replayed events (same event id) are no-ops.
 * Event => order status transitions come from the gateway's mapEvent().
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Order;
use App\Services\PaymentGatewayFactory;

class WebhookController
{
    public function handle(array $params): void
    {
        $driver = strtolower((string) $params['driver']);
        $gateway = PaymentGatewayFactory::make($driver);
        if ($gateway === null) {
            throw HttpException::notFound('unknown_webhook_driver');
        }

        $raw = Request::raw();
        $signature = Request::header('X-Signature') ?? '';
        $secret = PaymentGatewayFactory::webhookSecret($driver);

        if (!$gateway->verifyWebhook($raw, $signature, $secret)) {
            throw HttpException::forbidden('invalid_signature');
        }

        $event = json_decode($raw, true);
        if (!is_array($event) || !isset($event['type'])) {
            throw HttpException::badRequest('invalid_event_payload');
        }

        // Idempotency: skip already-processed event ids.
        $eventId = (string) ($event['event_id'] ?? '');
        if ($eventId !== '' && $this->wasProcessed($eventId)) {
            Response::json(['received' => true, 'duplicate' => true]);
            return;
        }

        $transition = $gateway->mapEvent($event);
        if ($transition === null) {
            Response::json(['received' => true, 'ignored' => true]);
            return;
        }

        $orderRef = (string) ($event['order_ref'] ?? ($event['data']['order_ref'] ?? ''));
        $order = $orderRef !== '' ? Order::findByRef($orderRef) : null;
        if ($order === null) {
            throw HttpException::notFound('order_not_found_for_webhook');
        }

        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'UPDATE orders SET payment_status = :ps, order_status = :os, updated_at = NOW() WHERE id = :id'
            );
            $stmt->execute([
                'ps' => (string) $transition['payment_status'],
                'os' => (string) $transition['order_status'],
                'id' => (int) $order['id'],
            ]);
            if ($eventId !== '') {
                $stmt = $pdo->prepare(
                    'INSERT INTO webhook_events (event_id, driver, type, payload) VALUES (:eid, :driver, :type, :payload)'
                );
                $stmt->execute([
                    'eid'    => $eventId,
                    'driver' => $driver,
                    'type'   => (string) $event['type'],
                    'payload' => $raw,
                ]);
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        Response::json(['received' => true, 'order_ref' => $orderRef, 'status' => $transition['payment_status']]);
    }

    private function wasProcessed(string $eventId): bool
    {
        $stmt = Database::connection()->prepare('SELECT 1 FROM webhook_events WHERE event_id = :eid LIMIT 1');
        $stmt->execute(['eid' => $eventId]);
        return $stmt->fetchColumn() !== false;
    }
}