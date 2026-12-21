<?php
/**
 * Sandbox gateway: deterministic mock for local dev / E2E.
 * - createIntent always succeeds with status 'requires_action' (pay_url).
 * - captureIntent marks the intent paid (in-memory registry + storage file).
 * - verifyWebhook: HMAC-SHA256 over "{timestamp}.{rawBody}" with the driver
 *   secret, compared with hash_equals; timestamps older than tolerance are rejected.
 * - mapEvent: payment.succeeded => paid, payment.failed => failed,
 *   payment.refunded => refunded, otherwise null.
 */
declare(strict_types=1);

namespace App\Services;

use App\Core\Config;

class SandboxGateway implements PaymentGateway
{
    public function name(): string
    {
        return 'sandbox';
    }

    public function createIntent(string $orderRef, float $amount, string $currency, array $meta = []): array
    {
        $intentId = 'sbx_' . bin2hex(random_bytes(8));
        $this->remember($intentId, ['status' => 'requires_action', 'amount' => $amount, 'currency' => $currency]);

        $base = rtrim((string) Config::get('APP_URL', 'http://127.0.0.1:8080'), '/');
        return [
            'intent_id' => $intentId,
            'status'    => 'requires_action',
            'amount'    => $amount,
            'currency'  => $currency,
            'driver'    => 'sandbox',
            'pay_url'   => $base . '/api/webhooks/sandbox?intent=' . $intentId . '&result=success',
        ];
    }

    public function captureIntent(string $intentId, float $amount): bool
    {
        $state = $this->read($intentId);
        if ($state === null) {
            return false;
        }
        $state['status'] = 'paid';
        $state['captured_at'] = date('c');
        $this->remember($intentId, $state);
        return true;
    }

    public function refund(string $intentId, float $amount): ?string
    {
        $state = $this->read($intentId);
        if ($state === null || ($state['status'] ?? '') !== 'paid') {
            return null;
        }
        $state['status'] = 'refunded';
        $this->remember($intentId, $state);
        return 're_' . bin2hex(random_bytes(6));
    }

    public function verifyWebhook(string $rawBody, string $signature, string $secret, int $toleranceSec = 300): bool
    {
        $ts = (int) ($_SERVER['HTTP_X_TIMESTAMP'] ?? 0);
        if ($ts <= 0 || abs(time() - $ts) > $toleranceSec) {
            return false;
        }
        $expected = hash_hmac('sha256', $ts . '.' . $rawBody, $secret);
        return hash_equals($expected, $signature);
    }

    public function mapEvent(array $event): ?array
    {
        $type = (string) ($event['type'] ?? '');
        return match ($type) {
            'payment.succeeded' => ['payment_status' => 'paid', 'order_status' => 'processing'],
            'payment.failed'    => ['payment_status' => 'failed', 'order_status' => 'payment_failed'],
            'payment.refunded'  => ['payment_status' => 'refunded', 'order_status' => 'refunded'],
            default             => null,
        };
    }

    /** @param array<string, mixed> $state */
    private function remember(string $intentId, array $state): void
    {
        $dir = dirname(__DIR__, 2) . '/storage/cache';
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        @file_put_contents($dir . '/sbx_' . preg_replace('/[^a-z0-9_]/i', '', $intentId) . '.json', json_encode($state));
    }

    /** @return array<string, mixed>|null */
    private function read(string $intentId): ?array
    {
        $file = dirname(__DIR__, 2) . '/storage/cache/sbx_' . preg_replace('/[^a-z0-9_]/i', '', $intentId) . '.json';
        if (!is_file($file)) {
            return null;
        }
        $data = json_decode((string) file_get_contents($file), true);
        return is_array($data) ? $data : null;
    }
}