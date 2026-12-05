import {
  fetchRazorpayOrder,
  fetchRazorpayOrderPayment,
  formatDateTime,
  hmacSha256Hex,
  issueDownloadToken,
  issueProLicenseKey,
  jsonResponse,
  kvGetOrder,
  kvPutOrder,
  notifyOwnerEdge,
  timingSafeEqualStr,
} from './_lib.js';

export async function onRequestPost({ request, env, waitUntil }) {
  const rawBody = await request.text();
  let event = {};
  try {
    event = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return jsonResponse({ success: false }, 400);
  }

  const payEntity = event?.payload?.payment?.entity || null;
  const ordEntity = event?.payload?.order?.entity || null;
  const orderId = String(payEntity?.order_id || ordEntity?.id || '').trim();
  const paymentId = String(payEntity?.id || '').trim();
  if (!/^[a-zA-Z0-9_]{6,64}$/.test(orderId)) {
    return jsonResponse({ success: false }, 400);
  }

  const webhookSecret = String(env?.RAZORPAY_WEBHOOK_SECRET || '').trim();
  if (webhookSecret) {
    const sigHeader = String(request.headers.get('x-razorpay-signature') || '').trim();
    const expected = await hmacSha256Hex(webhookSecret, rawBody);
    if (!sigHeader || !timingSafeEqualStr(expected, sigHeader)) {
      return jsonResponse({ success: false }, 403);
    }
  } else {
    const livePayment = await fetchRazorpayOrderPayment(env, orderId);
    if (!livePayment || !livePayment.id) {
      return jsonResponse({ received: true, verified: false });
    }
  }

  if (payEntity && (payEntity.status === 'captured' || payEntity.status === 'authorized')) {
    let existing = await kvGetOrder(env, orderId);
    if (!existing) {
      const rzpOrder = await fetchRazorpayOrder(env, orderId);
      const notes = rzpOrder?.notes || {};
      existing = {
        product: notes.product || 'Razorpay Payment',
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
    const acq = payEntity.acquirer_data || {};
    const keySecret = String(env?.RAZORPAY_KEY_SECRET || '').trim();
    const dlToken = await issueDownloadToken(keySecret, orderId, paymentId, existing.product);
    const licInfo = existing.license_key
      ? null
      : await issueProLicenseKey(keySecret, orderId, paymentId, existing.product, existing.items);
    const savedOrder = {
      ...existing,
      status: 'paid',
      payment_id: paymentId || existing.payment_id,
      payment_method: payEntity.method || 'razorpay',
      vpa: payEntity.vpa || payEntity.upi?.vpa || existing.vpa || '',
      utr: acq.rrn || acq.upi_transaction_id || existing.utr || '',
      amount: payEntity.amount ? Math.round(Number(payEntity.amount) / 100) : existing.amount,
      verified_at: existing.verified_at || formatDateTime(),
      download_token: existing.download_token || dlToken,
      license_key: existing.license_key || licInfo?.license_key || null,
      license_plan: existing.license_plan || licInfo?.license_plan || null,
      license_expires_at: existing.license_expires_at || licInfo?.license_expires_at || null,
    };
    if (!existing.owner_notified) {
      savedOrder.owner_notified = true;
      if (typeof waitUntil === 'function') waitUntil(notifyOwnerEdge(env, orderId, savedOrder));
      else await notifyOwnerEdge(env, orderId, savedOrder);
    }
    await kvPutOrder(env, orderId, savedOrder);
  }

  return jsonResponse({ received: true });
}
