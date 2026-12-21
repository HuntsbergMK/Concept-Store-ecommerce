<?php
/**
 * Cash on delivery: no external call; intent is created 'pending' and the
 * order stays unpaid until the courier collects. Webhook verification is
 * unused for COD (no driver callbacks).
 */
declare(strict_types=1);

namespace App\Services;

class CodGateway implements PaymentGateway
{
    public function name(): string
    {
        return 'cod';
    }

    public function createIntent(string $orderRef, float $amount, string $currency, array $meta = []): array
    {
        return [
            'intent_id' => 'cod_' . $orderRef,
            'status'    => 'pending',
            'amount'    => $amount,
            'currency'  => $currency,
            'driver'    => 'cod',
        ];
    }

    public function captureIntent(string $intentId, float $amount): bool
    {
        return str_starts_with($intentId, 'cod_');
    }

    public function refund(string $intentId, float $amount): ?string
    {
        return null; // handled manually by staff
    }

    public function verifyWebhook(string $rawBody, string $signature, string $secret, int $toleranceSec = 300): bool
    {
        return false; // COD has no webhooks
    }

    public function mapEvent(array $event): ?array
    {
        return null;
    }
}