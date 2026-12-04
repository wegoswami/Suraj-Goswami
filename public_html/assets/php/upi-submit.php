<?php
require_once __DIR__ . '/_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sgd_json_response(['success' => false, 'msg' => 'Method not allowed'], 405);
}

$data = sgd_read_input();
$name = sgd_sanitize((string) ($data['name'] ?? ''));
$phone = sgd_sanitize((string) ($data['phone'] ?? ''));
$email = sgd_sanitize((string) ($data['email'] ?? ''));
$note = sgd_sanitize((string) ($data['note'] ?? ''));
$product = sgd_sanitize((string) ($data['product'] ?? 'Service Payment')) ?: 'Service Payment';
$utr = strtoupper(preg_replace('/[^A-Za-z0-9-]/', '', trim((string) ($data['utr'] ?? ''))));
$pricing = sgd_resolve_pricing((float) ($data['amount'] ?? 0), $product, (string) ($data['coupon'] ?? ''), $data['items'] ?? null);
$amount = (float) $pricing['amount'];

if (strlen($name) < 2) {
    sgd_json_response(['success' => false, 'msg' => 'Please enter your full name.'], 400);
}
if (strlen(preg_replace('/\D/', '', $phone)) < 10) {
    sgd_json_response(['success' => false, 'msg' => 'Please enter a valid 10-digit WhatsApp number.'], 400);
}
if (!is_finite($amount) || $amount < 100) {
    sgd_json_response(['success' => false, 'msg' => 'Minimum payment amount is ₹100.'], 400);
}
if (strlen($utr) < 6 || strlen($utr) > 32) {
    sgd_json_response(['success' => false, 'msg' => 'Enter a valid UPI Transaction ID / 12-digit UTR number.'], 400);
}

$incomingLast10 = substr(preg_replace('/\D/', '', $phone), -10);
$orders = sgd_load_json('orders.json', []);
foreach ($orders as $existingId => $existingOrder) {
    if (is_array($existingOrder) && ($existingOrder['utr'] ?? '') === $utr) {
        $existingLast10 = substr(preg_replace('/\D/', '', (string) ($existingOrder['customer']['phone'] ?? '')), -10);
        $sameClientAndAmount = ($incomingLast10 !== '' && $existingLast10 === $incomingLast10 && (int) round((float) ($existingOrder['amount'] ?? 0)) === (int) round($amount));
        if (!$sameClientAndAmount) {
            sgd_json_response([
                'success'   => false,
                'duplicate' => true,
                'msg'       => 'Ye UTR number pehle hi ek order mein use ho chuka hai! Har payment ke liye naya 12-digit UTR enter karein.',
            ], 409);
        }
        sgd_json_response([
            'success'       => true,
            'duplicate'     => true,
            'order_id'      => $existingId,
            'utr'           => $utr,
            'amount'        => $existingOrder['amount'] ?? $amount,
            'subtotal'      => $existingOrder['subtotal'] ?? ($existingOrder['amount'] ?? $amount),
            'discount'      => $existingOrder['discount'] ?? 0,
            'coupon'        => $existingOrder['coupon'] ?? '',
            'product'       => $existingOrder['product'] ?? $product,
            'status'        => $existingOrder['status'] ?? 'pending_verification',
            'created'       => $existingOrder['created'] ?? date('Y-m-d H:i:s'),
            'whatsapp_url'  => sgd_build_whatsapp_url((string) $existingId, $existingOrder),
            'whatsapp_text' => sgd_build_whatsapp_text((string) $existingId, $existingOrder),
        ]);
    }
}

$orderId = 'upi_' . bin2hex(random_bytes(6));
$order = [
    'product'  => $product,
    'items'    => $pricing['items'],
    'subtotal' => $pricing['subtotal'],
    'discount' => $pricing['discount'],
    'coupon'   => $pricing['coupon'],
    'amount'   => $amount,
    'method'   => 'upi',
    'status'   => 'pending_verification',
    'utr'      => $utr,
    'customer' => [
        'name'  => $name,
        'phone' => $phone,
        'email' => $email,
        'note'  => $note,
    ],
    'created' => date('Y-m-d H:i:s'),
];
$orders[$orderId] = $order;
sgd_save_json('orders.json', $orders);

sgd_json_response([
    'success'       => true,
    'order_id'      => $orderId,
    'utr'           => $utr,
    'amount'        => $amount,
    'subtotal'      => $pricing['subtotal'],
    'discount'      => $pricing['discount'],
    'coupon'        => $pricing['coupon'],
    'product'       => $product,
    'status'        => 'pending_verification',
    'created'       => $order['created'],
    'whatsapp_url'  => sgd_build_whatsapp_url($orderId, $order),
    'whatsapp_text' => sgd_build_whatsapp_text($orderId, $order),
]);
