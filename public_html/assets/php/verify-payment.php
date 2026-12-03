<?php
require_once __DIR__ . '/_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sgd_json_response(['success' => false, 'msg' => 'Method not allowed'], 405);
}

$cfg = sgd_config();
if ($cfg['key_secret'] === '') {
    sgd_json_response(['success' => false, 'msg' => 'Server not configured: RAZORPAY_KEY_SECRET missing'], 500);
}

$data = sgd_read_input();
$orderId = trim((string) ($data['razorpay_order_id'] ?? ''));
$paymentId = trim((string) ($data['razorpay_payment_id'] ?? ''));
$signature = trim((string) ($data['razorpay_signature'] ?? ''));

if (
    !preg_match('/^[a-zA-Z0-9_]{6,64}$/', $orderId) ||
    !preg_match('/^[a-zA-Z0-9_]{6,64}$/', $paymentId) ||
    !preg_match('/^[a-fA-F0-9]{32,128}$/', $signature)
) {
    sgd_json_response(['success' => false, 'msg' => 'Missing or invalid verification fields'], 400);
}

$expected = hash_hmac('sha256', $orderId . '|' . $paymentId, $cfg['key_secret']);
if (!hash_equals(strtolower($expected), strtolower($signature))) {
    sgd_json_response(['success' => false, 'msg' => 'Signature verification failed'], 403);
}

$orders = sgd_load_json('orders.json', []);
$existing = is_array($orders[$orderId] ?? null) ? $orders[$orderId] : [
    'product' => 'Razorpay Payment',
    'amount'  => 0,
    'method'  => 'razorpay',
    'created' => date('Y-m-d H:i:s'),
];

$existing['status'] = 'paid';
$existing['payment_id'] = $paymentId;
$existing['verified_at'] = $existing['verified_at'] ?? date('Y-m-d H:i:s');
$orders[$orderId] = $existing;
sgd_save_json('orders.json', $orders);

sgd_json_response([
    'success'       => true,
    'msg'           => 'Payment verified',
    'order_id'      => $orderId,
    'amount'        => $existing['amount'] ?? 0,
    'product'       => $existing['product'] ?? 'Razorpay Payment',
    'whatsapp_url'  => sgd_build_whatsapp_url($orderId, $existing),
    'whatsapp_text' => sgd_build_whatsapp_text($orderId, $existing),
]);
