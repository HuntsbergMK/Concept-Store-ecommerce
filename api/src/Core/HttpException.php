<?php
/**
 * Generic HTTP error carrier. Router/ErrorHandler render it as JSON.
 */
declare(strict_types=1);

namespace App\Core;

class HttpException extends \RuntimeException
{
    /** @param array<string, mixed> $context */
    public function __construct(
        private int $status,
        string $message,
        private array $context = []
    ) {
        parent::__construct($message, $status);
    }

    public function status(): int
    {
        return $this->status;
    }

    /** @return array<string, mixed> */
    public function context(): array
    {
        return $this->context;
    }

    public static function notFound(string $message = 'not_found'): self
    {
        return new self(404, $message);
    }

    public static function badRequest(string $message, array $context = []): self
    {
        return new self(400, $message, $context);
    }

    public static function unauthorized(string $message = 'unauthorized'): self
    {
        return new self(401, $message);
    }

    public static function forbidden(string $message = 'forbidden'): self
    {
        return new self(403, $message);
    }

    public static function conflict(string $message): self
    {
        return new self(409, $message);
    }

    public static function tooManyRequests(string $message = 'rate_limited'): self
    {
        return new self(429, $message);
    }
}