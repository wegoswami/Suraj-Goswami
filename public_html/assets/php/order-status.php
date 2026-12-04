<?php
require_once __DIR__ . '/_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sgd_json_response(['success' => false, 'msg' => 'Method not allowed'], 405);
}

$orderId = trim((string) ($_GET['order_id'] ?? ''));
if (!preg_match('/^[a-zA-Z0-9_-]{6,64}$/', $orderId)) {
    sgd_json_response(['success' => false, 'msg' => 'Invalid order_id'], 400);
}

$cfg = sgd_config();
$orders = sgd_load_json('orders.json', []);
$order = is_array($orders[$orderId] ?? null) ? $orders[$orderId] : null;
$autoFetched = false;

if (
    strpos($orderId, 'order_') === 0 &&
    (!$order || ($order['status'] ?? '') !== 'paid') &&
    $cfg['key_id'] !== '' &&
    $cfg['key_secret'] !== '' &&
    function_exists('curl_init')
) {
    $ch = curl_init('https://api.razorpay.com/v1/orders/' . rawurlencode($orderId) . '/payments');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_USERPWD        => $cfg['key_id'] . ':' . $cfg['key_secret'],
        CURLOPT_TIMEOUT        => 10,
    ]);
    $raw = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($raw !== false && $httpCode >= 200 && $httpCode < 300) {
        $decoded = json_decode((string) $raw, true);
        $items = is_array($decoded['items'] ?? null) ? $decoded['items'] : [];
        $paidItem = null;
        foreach ($items as $it) {
            if (is_array($it) && (($it['status'] ?? '') === 'captured' || ($it['status'] ?? '') === 'authorized')) {
                $paidItem = $it;
                if ($it['status'] === 'captured') {
                    break;
                }
            }
        }
        if ($paidItem !== null && !empty($paidItem['id'])) {
            $acq = is_array($paidItem['acquirer_data'] ?? null) ? $paidItem['acquirer_data'] : [];
            $utr = trim((string) ($acq['rrn'] ?? $acq['upi_transaction_id'] ?? ''));
            $vpa = trim((string) ($paidItem['vpa'] ?? ($paidItem['upi']['vpa'] ?? '')));
            $amtInr = !empty($paidItem['amount']) ? (int) round(((float) $paidItem['amount']) / 100) : 0;

            if (!$order) {
                $order = [
                    'product' => 'Razorpay Payment',
                    'amount'  => $amtInr,
                    'method'  => 'razorpay',
                    'created' => date('Y-m-d H:i:s'),
                ];
            }
            $order['status'] = 'paid';
            $order['payment_id'] = (string) $paidItem['id'];
            $order['payment_method'] = (string) ($paidItem['method'] ?? 'razorpay');
            if ($vpa !== '') {
                $order['vpa'] = $vpa;
            }
            if ($utr !== '') {
                $order['utr'] = $utr;
            }
            if (empty($order['amount']) && $amtInr > 0) {
                $order['amount'] = $amtInr;
            }
            $order['verified_at'] = $order['verified_at'] ?? date('Y-m-d H:i:s');
            $orders[$orderId] = $order;
            sgd_save_json('orders.json', $orders);
            $autoFetched = true;
        }
    }
}

if (!$order) {
    sgd_json_response([
        'success'  => false,
        'order_id' => $orderId,
        'status'   => 'not_found',
    ]);
}

sgd_json_response([
    'success'        => true,
    'order_id'       => $orderId,
    'status'         => $order['status'] ?? 'created',
    'auto_fetched'   => $autoFetched,
    'payment_id'     => $order['payment_id'] ?? '',
    'payment_method' => $order['payment_method'] ?? ($order['method'] ?? 'razorpay'),
    'vpa'            => $order['vpa'] ?? '',
    'utr'            => $order['utr'] ?? '',
    'subtotal'       => $order['subtotal'] ?? ($order['amount'] ?? 0),
    'discount'       => $order['discount'] ?? 0,
    'coupon'         => $order['coupon'] ?? '',
    'items'          => is_array($order['items'] ?? null) ? $order['items'] : [],
    'amount'         => $order['amount'] ?? 0,
    'product'        => $order['product'] ?? 'Website / Service',
    'method'         => $order['method'] ?? 'razorpay',
    'customer'       => is_array($order['customer'] ?? null) ? $order['customer'] : [],
    'verified_at'    => $order['verified_at'] ?? '',
    'whatsapp_url'   => sgd_build_whatsapp_url($orderId, $order),
    'whatsapp_text'  => sgd_build_whatsapp_text($orderId, $order),
]);
