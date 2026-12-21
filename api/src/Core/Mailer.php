<?php
/**
 * Thin mailer over PHP mail() with optional SMTP-ish headers.
 * Order confirmation mails are sent AFTER commit; failures are logged and
 * never fail the checkout.
 */
declare(strict_types=1);

namespace App\Core;

class Mailer
{
    public static function send(string $to, string $subject, string $htmlBody): bool
    {
        $from = (string) Config::get('MAIL_FROM', 'noreply@concept-store.example');
        $headers = [
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=utf-8',
            'From: Concept Store <' . $from . '>',
        ];

        $ok = @mail($to, $subject, $htmlBody, implode("\r\n", $headers));
        if (!$ok) {
            error_log('[api] mail send failed for ' . $to . ' subject=' . $subject);
        }
        return $ok;
    }

    public static function orderConfirmation(array $order): bool
    {
        $subject = 'Your order ' . $order['order_ref'] . ' — Concept Store';
        $lines = [
            '<h2>Thank you for your order!</h2>',
            '<p>Order reference: <strong>' . htmlspecialchars((string) $order['order_ref'], ENT_QUOTES) . '</strong></p>',
            '<p>Total: ' . number_format((float) $order['total'], 2) . ' ' . htmlspecialchars((string) $order['currency'], ENT_QUOTES) . '</p>',
            '<p>Status: ' . htmlspecialchars((string) $order['payment_status'], ENT_QUOTES) . '</p>',
        ];
        return self::send((string) $order['customer_email'], $subject, implode("\n", $lines));
    }
}