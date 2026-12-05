<?php
declare(strict_types=1);
error_reporting(0);
@ini_set('display_errors', '0');

define('SGD_UPI_ID', 'suraj1461997-3@okhdfcbank');
define('SGD_MERCHANT_NAME', 'Suraj Goswami Digital');
define('SGD_WHATSAPP_NUMBER', '917289056643');

function sgd_config(): array {
    static $cfg = null;
    if ($cfg !== null) {
        return $cfg;
    }
    $fileCfg = [];
    $cfgFile = __DIR__ . '/config.php';
    if (is_file($cfgFile)) {
        $loaded = require $cfgFile;
        if (is_array($loaded)) {
            $fileCfg = $loaded;
        }
    }
    $cfg = [
        'key_id'     => trim((string) (getenv('RAZORPAY_KEY_ID') ?: ($fileCfg['RAZORPAY_KEY_ID'] ?? ''))),
        'key_secret' => trim((string) (getenv('RAZORPAY_KEY_SECRET') ?: ($fileCfg['RAZORPAY_KEY_SECRET'] ?? ''))),
        'email'      => trim((string) (getenv('CONTACT_EMAIL') ?: ($fileCfg['CONTACT_EMAIL'] ?? 'suraj@surajgoswami.pro'))),
    ];
    return $cfg;
}

function sgd_json_response(array $payload, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function sgd_read_input(): array {
    $raw = file_get_contents('php://input');
    if (is_string($raw) && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            return $decoded;
        }
    }
    return $_POST;
}

function sgd_sanitize(?string $val): string {
    $clean = strip_tags(trim((string) $val));
    return htmlspecialchars($clean, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function sgd_store_path(string $name): string {
    $dir = __DIR__ . '/store';
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
        @file_put_contents($dir . '/.htaccess', "Require all denied\n");
    }
    return $dir . '/' . basename($name);
}

function sgd_load_json(string $name, array $fallback = []): array {
    $path = sgd_store_path($name);
    if (!is_file($path)) {
        return $fallback;
    }
    $raw = @file_get_contents($path);
    if (!is_string($raw) || $raw === '') {
        return $fallback;
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : $fallback;
}

function sgd_save_json(string $name, array $data): void {
    $path = sgd_store_path($name);
    @file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
}

function sgd_resolve_pricing(float $rawAmount, string $product, string $rawCoupon = '', $rawItems = null): array {
    $couponCode = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', trim($rawCoupon)));
    $coupons = [
        'FIRST10'   => ['pct' => 10, 'label' => '10% First Order Discount'],
        'WELCOME10' => ['pct' => 10, 'label' => '10% Welcome Discount'],
    ];
    $items = [];
    if (is_array($rawItems) && count($rawItems) > 0) {
        foreach (array_slice($rawItems, 0, 20) as $it) {
            if (!is_array($it)) continue;
            $itName = substr(sgd_sanitize((string) ($it['name'] ?? 'Service Package')), 0, 100);
            $itQty = max(1, min(20, (int) ($it['qty'] ?? 1)));
            $itPrice = max(0, (int) round((float) ($it['price'] ?? 0)));
            if (stripos($itName, 'surajrank pro') !== false) {
                $itPrice = 1999;
            }
            if ($itPrice > 0) {
                $items[] = ['name' => $itName, 'qty' => $itQty, 'price' => $itPrice];
            }
        }
    }

    $subtotal = 0;
    if (count($items) > 0) {
        foreach ($items as $it) {
            $subtotal += ($it['price'] * $it['qty']);
        }
    } else {
        $subtotal = (int) round($rawAmount);
        if (stripos($product, 'surajrank pro') !== false) {
            $subtotal = 1999;
        }
    }

    $discount = 0;
    $appliedCoupon = '';
    if ($couponCode !== '' && isset($coupons[$couponCode]) && $subtotal >= 200) {
        $discount = (int) round(($subtotal * $coupons[$couponCode]['pct']) / 100);
        if (($subtotal - $discount) < 100) {
            $discount = max(0, $subtotal - 100);
        }
        $appliedCoupon = $couponCode;
    }

    return [
        'product'  => $product,
        'items'    => $items,
        'subtotal' => $subtotal,
        'discount' => $discount,
        'coupon'   => $appliedCoupon,
        'amount'   => max(0, $subtotal - $discount),
    ];
}

function sgd_build_whatsapp_text(string $orderId, array $order): string {
    $cust = is_array($order['customer'] ?? null) ? $order['customer'] : [];
    $amt = (int) round((float) ($order['amount'] ?? 0));
    $ref = (string) ($order['payment_id'] ?? $order['utr'] ?? $orderId);
    $method = ($order['method'] ?? '') === 'upi' ? 'Direct UPI (' . SGD_UPI_ID . ')' : 'Razorpay Online';
    $status = ($order['status'] ?? '') === 'paid' ? 'PAID & VERIFIED' : 'UTR SUBMITTED (VERIFY)';

    $lines = [
        'NEW PAID ORDER — Suraj Goswami Digital',
        '--------------------------------',
        'Order ID: ' . $orderId,
        'Ref / Pay ID: ' . $ref,
        'Service: ' . ($order['product'] ?? 'Website / Service'),
    ];
    if (!empty($order['coupon']) && (int) ($order['discount'] ?? 0) > 0) {
        $lines[] = 'Coupon (' . $order['coupon'] . '): -Rs. ' . number_format((int) $order['discount']);
    }
    $lines = array_merge($lines, [
        'Amount: Rs. ' . number_format($amt),
        'Method: ' . $method,
        'Status: ' . $status,
        'Client Name: ' . ($cust['name'] ?? 'Customer'),
        'WhatsApp: ' . ($cust['phone'] ?? 'Not provided'),
    ]);
    if (!empty($cust['email'])) {
        $lines[] = 'Email: ' . $cust['email'];
    }
    if (!empty($cust['note'])) {
        $lines[] = 'Note: ' . $cust['note'];
    }
    $lines[] = 'Time: ' . ($order['verified_at'] ?? $order['created'] ?? date('Y-m-d H:i:s'));
    return implode("\n", $lines);
}

function sgd_build_whatsapp_url(string $orderId, array $order): string {
    return 'https://wa.me/' . SGD_WHATSAPP_NUMBER . '?text=' . rawurlencode(sgd_build_whatsapp_text($orderId, $order));
}
