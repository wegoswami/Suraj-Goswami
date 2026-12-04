<?php
require_once __DIR__ . '/_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sgd_json_response(['success' => false, 'msg' => 'Method not allowed'], 405);
}

$cfg = sgd_config();
if ($cfg['key_id'] === '' || $cfg['key_secret'] === '') {
    sgd_json_response([
        'success' => false,
        'msg'     => 'Server not configured: RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing in environment or assets/php/config.php',
    ]);
}

$data = sgd_read_input();
$product = sgd_sanitize((string) ($data['product'] ?? 'Payment')) ?: 'Payment';
$customerName = sgd_sanitize((string) ($data['name'] ?? ''));
$customerPhone = sgd_sanitize((string) ($data['phone'] ?? ''));
$customerEmail = sgd_sanitize((string) ($data['email'] ?? ''));
$customerNote = sgd_sanitize((string) ($data['note'] ?? ''));
$pricing = sgd_resolve_pricing((float) ($data['amount'] ?? 0), $product, (string) ($data['coupon'] ?? ''), $data['items'] ?? null);
$amount = (float) $pricing['amount'];

if (!is_finite($amount) || $amount < 1) {
    sgd_json_response(['success' => false, 'msg' => 'Invalid amount'], 400);
}

if (!function_exists('curl_init')) {
    sgd_json_response(['success' => false, 'msg' => 'PHP cURL extension unavailable on server'], 500);
}

$amountPaise = (int) round($amount * 100);
$ch = curl_init('https://api.razorpay.com/v1/orders');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_USERPWD        => $cfg['key_id'] . ':' . $cfg['key_secret'],
    CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
    CURLOPT_POSTFIELDS     => json_encode([
        'amount'   => $amountPaise,
        'currency' => 'INR',
        'notes'    => [
            'product'       => $product,
            'customer_name' => $customerName,
            'phone'         => $customerPhone,
            'coupon'        => $pricing['coupon'] ?: 'none',
        ],
    ]),
    CURLOPT_TIMEOUT        => 20,
]);

$raw = curl_exec($ch);
$httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($raw === false) {
    sgd_json_response(['success' => false, 'msg' => 'Razorpay network error: ' . $curlErr], 502);
}

$order = json_decode((string) $raw, true);
if ($httpCode < 200 || $httpCode >= 300 || !is_array($order) || empty($order['id'])) {
    $errMsg = $order['error']['description'] ?? $order['error']['reason'] ?? ('Razorpay order failed (HTTP ' . $httpCode . ')');
    sgd_json_response(['success' => false, 'msg' => $errMsg], $httpCode >= 400 ? $httpCode : 400);
}

$orders = sgd_load_json('orders.json', []);
$orders[$order['id']] = [
    'product'  => $product,
    'items'    => $pricing['items'],
    'subtotal' => $pricing['subtotal'],
    'discount' => $pricing['discount'],
    'coupon'   => $pricing['coupon'],
    'amount'   => $amount,
    'method'   => 'razorpay',
    'status'   => 'created',
    'customer' => [
        'name'  => $customerName,
        'phone' => $customerPhone,
        'email' => $customerEmail,
        'note'  => $customerNote,
    ],
    'created' => date('Y-m-d H:i:s'),
];
sgd_save_json('orders.json', $orders);

sgd_json_response([
    'success'  => true,
    'order_id' => $order['id'],
    'amount'   => $amount,
    'subtotal' => $pricing['subtotal'],
    'discount' => $pricing['discount'],
    'coupon'   => $pricing['coupon'],
    'key_id'   => $cfg['key_id'],
]);
