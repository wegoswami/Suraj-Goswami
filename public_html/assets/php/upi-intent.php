<?php
require_once __DIR__ . '/_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sgd_json_response(['success' => false, 'msg' => 'Method not allowed'], 405);
}

$data = sgd_read_input();
$name = sgd_sanitize((string) ($data['name'] ?? '')) ?: 'Direct UPI Client';
$phone = sgd_sanitize((string) ($data['phone'] ?? ''));
$email = sgd_sanitize((string) ($data['email'] ?? ''));
$note = sgd_sanitize((string) ($data['note'] ?? ''));
$product = sgd_sanitize((string) ($data['product'] ?? 'Service Payment')) ?: 'Service Payment';
$pricing = sgd_resolve_pricing((float) ($data['amount'] ?? 0), $product, (string) ($data['coupon'] ?? ''), $data['items'] ?? null);
$amount = (float) $pricing['amount'];

if (!is_finite($amount) || $amount < 100) {
    sgd_json_response(['success' => false, 'msg' => 'Invalid amount'], 400);
}

$orders = sgd_load_json('orders.json', []);
$requestedId = trim((string) ($data['order_id'] ?? ''));
$orderId = '';
if (
    preg_match('/^upi_[a-zA-Z0-9_-]{6,48}$/', $requestedId) &&
    is_array($orders[$requestedId] ?? null) &&
    (($orders[$requestedId]['status'] ?? '') !== 'paid')
) {
    $orderId = $requestedId;
} else {
    $orderId = 'upi_' . bin2hex(random_bytes(6));
}

$prev = is_array($orders[$orderId] ?? null) ? $orders[$orderId] : [];
$orders[$orderId] = array_merge($prev, [
    'product'  => $product,
    'items'    => $pricing['items'],
    'subtotal' => $pricing['subtotal'],
    'discount' => $pricing['discount'],
    'coupon'   => $pricing['coupon'],
    'amount'   => $amount,
    'method'   => 'upi',
    'status'   => $prev['status'] ?? 'awaiting_payment',
    'customer' => [
        'name'  => $name,
        'phone' => $phone,
        'email' => $email,
        'note'  => $note,
    ],
    'created'  => $prev['created'] ?? date('Y-m-d H:i:s'),
]);
sgd_save_json('orders.json', $orders);

sgd_json_response([
    'success'  => true,
    'order_id' => $orderId,
    'status'   => $orders[$orderId]['status'],
    'amount'   => $amount,
    'subtotal' => $pricing['subtotal'],
    'discount' => $pricing['discount'],
    'coupon'   => $pricing['coupon'],
    'product'  => $product,
]);
