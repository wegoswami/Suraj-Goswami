<?php
require_once __DIR__ . '/_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sgd_json_response(['success' => false, 'message' => 'Method not allowed'], 405);
}

$data = sgd_read_input();
$name = sgd_sanitize((string) ($data['name'] ?? ''));
$email = sgd_sanitize((string) ($data['email'] ?? ''));
$phone = sgd_sanitize((string) ($data['phone'] ?? ''));
$service = sgd_sanitize((string) ($data['service'] ?? 'General Enquiry'));
$budget = sgd_sanitize((string) ($data['budget'] ?? ''));
$message = sgd_sanitize((string) ($data['message'] ?? ''));

if ($name === '' || $email === '' || $message === '') {
    sgd_json_response(['success' => false, 'message' => 'Required fields missing'], 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sgd_json_response(['success' => false, 'message' => 'Invalid email'], 400);
}

$leads = sgd_load_json('leads.json', []);
$maxId = 0;
foreach ($leads as $l) {
    if (isset($l['id']) && (int) $l['id'] > $maxId) {
        $maxId = (int) $l['id'];
    }
}
$leads[] = [
    'id'    => $maxId + 1,
    'name'  => $name,
    'email' => $email,
    'ph'    => $phone,
    'sv'    => $service ?: 'General Enquiry',
    'bg'    => $budget,
    'st'    => 'hot',
    'dt'    => date('Y-m-d H:i:s'),
    'mg'    => $message,
];
sgd_save_json('leads.json', $leads);

sgd_json_response(['success' => true, 'message' => 'Message sent successfully!']);
