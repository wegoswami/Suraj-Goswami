import {
  buildOrderWhatsAppText,
  buildOrderWhatsAppUrl,
  fetchRazorpayOrder,
  formatDateTime,
  hmacSha256Hex,
  issueDownloadToken,
  issueProLicenseKey,
  jsonResponse,
  kvGetOrder,
  kvPutOrder,
  notifyOwnerEdge,
  readBody,
  timingSafeEqualStr,
} from './_lib.js';

export async function onRequestPost({ request, env, waitUntil }) {
  const keySecret = String(env?.RAZORPAY_KEY_SECRET || '').trim();
  if (!keySecret) {
    return jsonResponse({ success: false, msg: 'Server not configured: RAZORPAY_KEY_SECRET missing' }, 500);
  }

  const data = await readBody(request);
  const orderId = String(data.razorpay_order_id || '').trim();
  const paymentId = String(data.razorpay_payment_id || '').trim();
  const signature = String(data.razorpay_signature || '').trim();

  if (
    !/^[a-zA-Z0-9_]{6,64}$/.test(orderId) ||
    !/^[a-zA-Z0-9_]{6,64}$/.test(paymentId) ||
    !/^[a-fA-F0-9]{32,128}$/.test(signature)
  ) {
    return jsonResponse({ success: false, msg: 'Missing or invalid verification fields' }, 400);
  }

  const expected = await hmacSha256Hex(keySecret, `${orderId}|${paymentId}`);
  if (!timingSafeEqualStr(expected, signature)) {
    return jsonResponse(
      { success: false, msg: 'Signature verification failed — payment could not be confirmed as genuine' },
      403
    );
  }

  let existing = await kvGetOrder(env, orderId);
  if (!existing) {
    const rzpOrder = await fetchRazorpayOrder(env, orderId);
    const notes = rzpOrder?.notes || {};
    existing = {
      product: notes.product || 'Razorpay Payment',
      subtotal: Number(notes.subtotal || 0) || (rzpOrder?.amount ? Math.round(rzpOrder.amount / 100) : 0),
      discount: Number(notes.discount || 0) || 0,
      coupon: notes.coupon && notes.coupon !== 'none' ? notes.coupon : '',
      amount: rzpOrder?.amount ? Math.round(rzpOrder.amount / 100) : 0,
      method: 'razorpay',
      customer: {
        name: notes.customer_name || 'Customer',
        phone: notes.phone || '',
        email: notes.email || '',
        note: notes.note || '',
      },
      created: formatDateTime(),
    };
  }

  const downloadToken = await issueDownloadToken(keySecret, orderId, paymentId, existing.product);
  const licInfo = existing.license_key
    ? null
    : await issueProLicenseKey(keySecret, orderId, paymentId, existing.product, existing.items);
  const savedOrder = {
    ...existing,
    status: 'paid',
    payment_id: paymentId,
    payment_method: existing.payment_method || 'razorpay',
    verified_at: existing.verified_at || formatDateTime(),
    download_token: existing.download_token || downloadToken,
    license_key: existing.license_key || licInfo?.license_key || null,
    license_plan: existing.license_plan || licInfo?.license_plan || null,
    license_expires_at: existing.license_expires_at || licInfo?.license_expires_at || null,
  };

  await kvPutOrder(env, orderId, savedOrder);
  if (!existing.owner_notified) {
    savedOrder.owner_notified = true;
    await kvPutOrder(env, orderId, savedOrder);
    if (typeof waitUntil === 'function') {
      waitUntil(notifyOwnerEdge(env, orderId, savedOrder));
    } else {
      await notifyOwnerEdge(env, orderId, savedOrder);
    }
  }

  return jsonResponse({
    success: true,
    msg: 'Payment verified',
    order_id: orderId,
    payment_id: paymentId,
    amount: savedOrder.amount || 0,
    product: savedOrder.product || 'Razorpay Payment',
    download_token: savedOrder.download_token || null,
    license_key: savedOrder.license_key || null,
    license_plan: savedOrder.license_plan || null,
    license_expires_at: savedOrder.license_expires_at || null,
    whatsapp_url: buildOrderWhatsAppUrl(orderId, savedOrder),
    whatsapp_text: buildOrderWhatsAppText(orderId, savedOrder),
  });
}
