<?php
/**
 * Payment gateway abstraction. All money is MAIN units (e.g. 500.00).
 * Implementations: CodGateway (always on), SandboxGateway (mock, deterministic).
 * Register a regional processor by implementing this interface + the factory.
 */
declare(strict_types=1);

namespace App\Services;

interface PaymentGateway
{
    /** Machine-readable driver id, e.g. 'cod' or 'sandbox'. */
    public function name(): string;

    /**
     * Create a payment intent for an order.
     *
     * @param string $orderRef public order reference
     * @param float  $amount   MAIN units
     * @param string $currency ISO-4217
     * @param array<string, mixed> $meta gateway hints (return_url, email, ...)
     * @return array<string, mixed> must contain 'intent_id' and 'status'
     *         ('pending'|'requires_action'|'paid'|'failed')
     */
    public function createIntent(string $orderRef, float $amount, string $currency, array $meta = []): array;

    /** Capture a previously created intent; true when captured. */
    public function captureIntent(string $intentId, float $amount): bool;

    /** Refund an intent (full or partial); returns transaction id or null. */
    public function refund(string $intentId, float $amount): ?string;

    /**
     * Verify a webhook signature (HMAC over raw body + timestamp).
     *
     * @param string $rawBody   exact bytes received
     * @param string $signature value of X-Signature header
     * @param string $secret    per-driver webhook secret
     * @param int    $toleranceSec max age of X-Timestamp
     */
    public function verifyWebhook(string $rawBody, string $signature, string $secret, int $toleranceSec = 300): bool;

    /** Map a verified webhook event to an order status transition, or null to ignore. */
    public function mapEvent(array $event): ?array;
}