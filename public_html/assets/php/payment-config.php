<?php
require_once __DIR__ . '/_bootstrap.php';

$cfg = sgd_config();
$configured = $cfg['key_id'] !== '' && $cfg['key_secret'] !== '';

sgd_json_response([
    'keyId'        => $cfg['key_id'],
    'configured'   => $configured,
    'upiId'        => SGD_UPI_ID,
    'merchantName' => SGD_MERCHANT_NAME,
]);
