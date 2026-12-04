<?php
require_once __DIR__ . '/_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sgd_json_response(['success' => false, 'msg' => 'Method not allowed'], 405);
}

$q = trim((string) ($_GET['q'] ?? ''));
if (strlen($q) < 6 || strlen($q) > 64) {
    sgd_json_response(['success' => false, 'msg' => 'Enter a valid Order ID or 10-digit WhatsApp number.'], 400);
}

$cleanDigits = preg_replace('/\D/', '', $q);
$isOrderId = (bool) preg_match('/^(order_|upi_)[a-zA-Z0-9_-]{4,60}$/', $q);
$orders = sgd_load_json('orders.json', []);
$matches = [];

if ($isOrderId) {
    if (isset($orders[$q]) && is_array($orders[$q])) {
        $matches[$q] = $orders[$q];
    }
} elseif (strlen($cleanDigits) >= 10) {
    $target10 = substr($cleanDigits, -10);
    foreach ($orders as $id => $ord) {
        if (!is_array($ord)) continue;
        $ordDigits = preg_replace('/\D/', '', (string) ($ord['customer']['phone'] ?? ''));
        if (strlen($ordDigits) >= 10 && substr($ordDigits, -10) === $target10) {
            $matches[$id] = $ord;
        }
    }
} else {
    sgd_json_response(['success' => false, 'msg' => 'Enter full Order ID or 10-digit mobile number.'], 400);
}

uasort($matches, function ($a, $b) {
    return strcmp((string) ($b['created'] ?? ''), (string) ($a['created'] ?? ''));
});

$results = [];
foreach (array_slice($matches, 0, 20, true) as $id => $o) {
    $cust = is_array($o['customer'] ?? null) ? $o['customer'] : [];
    $results[] = [
        'order_id'       => (string) $id,
        'status'         => $o['status'] ?? 'created',
        'payment_id'     => $o['payment_id'] ?? '',
        'utr'            => $o['utr'] ?? '',
        'payment_method' => $o['payment_method'] ?? ($o['method'] ?? 'razorpay'),
        'method'         => $o['method'] ?? 'razorpay',
        'product'        => $o['product'] ?? 'Website / Service',
        'items'          => is_array($o['items'] ?? null) ? $o['items'] : [],
        'subtotal'       => $o['subtotal'] ?? ($o['amount'] ?? 0),
        'discount'       => $o['discount'] ?? 0,
        'coupon'         => $o['coupon'] ?? '',
        'amount'         => $o['amount'] ?? 0,
        'customer'       => [
            'name'  => $cust['name'] ?? 'Client',
            'phone' => $cust['phone'] ?? '',
            'note'  => $cust['note'] ?? '',
        ],
        'created'        => $o['created'] ?? '',
        'verified_at'    => $o['verified_at'] ?? '',
        'whatsapp_url'   => sgd_build_whatsapp_url((string) $id, $o),
        'whatsapp_text'  => sgd_build_whatsapp_text((string) $id, $o),
    ];
}

sgd_json_response(['success' => true, 'orders' => $results]);
