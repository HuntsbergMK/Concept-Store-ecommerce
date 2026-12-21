<?php
/**
 * Resolves a PaymentGateway by driver id. Drivers enabled via PAYMENT_DRIVERS
 * env (comma list, e.g. "cod,sandbox"). A regional processor is added by
 * writing one class implementing PaymentGateway + a case here — checkout never changes.
 */
declare(strict_types=1);

namespace App\Services;

use App\Core\Config;
use App\Core\HttpException;

class PaymentGatewayFactory
{
    /** @return array<string, PaymentGateway> */
    public static function available(): array
    {
        $drivers = array_filter(array_map('trim', explode(',', (string) Config::get('PAYMENT_DRIVERS', 'cod,sandbox'))));
        $out = [];
        foreach ($drivers as $d) {
            $gw = self::make($d);
            if ($gw !== null) {
                $out[$gw->name()] = $gw;
            }
        }
        return $out;
    }

    public static function get(string $driver): PaymentGateway
    {
        $gw = self::make($driver);
        if ($gw === null) {
            throw HttpException::badRequest('unknown_payment_driver', ['driver' => $driver]);
        }
        return $gw;
    }

    public static function make(string $driver): ?PaymentGateway
    {
        return match (strtolower($driver)) {
            'cod'     => new CodGateway(),
            'sandbox' => new SandboxGateway(),
            default   => null,
        };
    }

    /** Per-driver webhook secret (env: WEBHOOK_SECRET_<DRIVER>). */
    public static function webhookSecret(string $driver): string
    {
        $secret = Config::get('WEBHOOK_SECRET_' . strtoupper($driver), '');
        if ($secret === null || $secret === '') {
            throw new HttpException(500, 'webhook_secret_missing', ['driver' => $driver]);
        }
        return $secret;
    }
}