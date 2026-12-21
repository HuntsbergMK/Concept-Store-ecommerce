<?php
/**
 * Admin promo-code CRUD: GET/POST /api/admin/promos, PUT/DELETE /api/admin/promos/{id}.
 */
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\PromoCode;

class AdminPromoController
{
    public function index(array $params): void
    {
        Response::json(['promos' => PromoCode::all('id DESC')]);
    }

    public function store(array $params): void
    {
        $body = Request::body();
        $code = strtoupper(trim((string) ($body['code'] ?? '')));
        if ($code === '' || !preg_match('/^[A-Z0-9_-]{3,40}$/', $code)) {
            throw HttpException::badRequest('invalid_code', ['hint' => 'A-Z 0-9 _ - , 3..40 chars']);
        }
        $type = (string) ($body['discount_type'] ?? 'percent');
        if (!in_array($type, ['percent', 'fixed'], true)) {
            throw HttpException::badRequest('invalid_discount_type');
        }
        $value = (int) ($body['discount_value'] ?? -1);
        if ($value <= 0 || ($type === 'percent' && $value > 100)) {
            throw HttpException::badRequest('invalid_discount_value');
        }

        $id = PromoCode::insert([
            'code'                => $code,
            'name'                => (string) ($body['name'] ?? '') ?: null,
            'discount_type'       => $type,
            'discount_value'      => $value,
            'min_subtotal_minor'  => isset($body['min_subtotal_minor']) ? (int) $body['min_subtotal_minor'] : null,
            'max_uses'            => isset($body['max_uses']) ? (int) $body['max_uses'] : null,
            'used_count'          => 0,
            'starts_at'           => (string) ($body['starts_at'] ?? '') ?: null,
            'expires_at'          => (string) ($body['expires_at'] ?? '') ?: null,
            'is_active'           => (int) ($body['is_active'] ?? 1),
        ]);
        Response::json(['promo' => PromoCode::find($id)], 201);
    }

    public function update(array $params): void
    {
        $id = (int) $params['id'];
        if (PromoCode::find($id) === null) {
            throw HttpException::notFound('promo_not_found');
        }
        $body = Request::body();
        $fields = [];
        foreach (['code', 'name', 'discount_type', 'starts_at', 'expires_at'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = $body[$f] === '' || $body[$f] === null ? null : (string) $body[$f];
            }
        }
        foreach (['discount_value', 'min_subtotal_minor', 'max_uses', 'is_active'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[$f] = $body[$f] === null ? null : (int) $body[$f];
            }
        }
        if (isset($fields['code'])) {
            $fields['code'] = strtoupper((string) $fields['code']);
        }
        if ($fields !== []) {
            PromoCode::update($id, $fields);
        }
        Response::json(['promo' => PromoCode::find($id)]);
    }

    public function destroy(array $params): void
    {
        $id = (int) $params['id'];
        if (PromoCode::find($id) === null) {
            throw HttpException::notFound('promo_not_found');
        }
        PromoCode::delete($id);
        Response::json(['deleted' => true, 'id' => $id]);
    }
}