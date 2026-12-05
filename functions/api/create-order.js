import {
  formatDateTime,
  jsonResponse,
  kvPutOrder,
  razorpayAuthHeader,
  readBody,
  resolveOrderPricing,
  sanitizeInput,
} from './_lib.js';

export async function onRequestPost({ request, env }) {
  const keyId = String(env?.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(env?.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) {
    return jsonResponse({
      success: false,
      msg: 'Server not configured: RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing in Cloudflare environment variables',
    });
  }

  const data = await readBody(request);
  const customerName = sanitizeInput(data.name || '');
  const customerPhone = sanitizeInput(data.phone || '');
  const customerEmail = sanitizeInput(data.email || '');
  const customerNote = sanitizeInput(data.note || '');
  const pricing = resolveOrderPricing(data.amount, data.product || 'Payment', data.coupon, data.items);
  const { product, items, subtotal, discount, amount, coupon } = pricing;

  if (!Number.isFinite(amount) || amount < 1) {
    return jsonResponse({ success: false, msg: 'Invalid amount' }, 400);
  }

  const amountPaise = Math.round(amount * 100);
  const auth = razorpayAuthHeader(env);

  try {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        notes: {
          product: product.slice(0, 120),
          customer_name: customerName.slice(0, 80),
          phone: customerPhone.slice(0, 24),
          email: customerEmail.slice(0, 80),
          note: customerNote.slice(0, 120),
          coupon: coupon || 'none',
          discount: String(discount || 0),
          subtotal: String(subtotal || amount),
        },
      }),
    });

    const rawText = await response.text();
    let order = null;
    try {
      order = rawText ? JSON.parse(rawText) : null;
    } catch {
      order = null;
    }

    if (!response.ok || !order || !order.id) {
      const errDesc =
        order?.error?.description ||
        order?.error?.reason ||
        `Razorpay order creation failed (HTTP ${response.status})`;
      return jsonResponse({ success: false, msg: errDesc }, response.status >= 400 ? response.status : 400);
    }

    await kvPutOrder(env, order.id, {
      product,
      items,
      subtotal,
      discount,
      coupon,
      amount,
      method: 'razorpay',
      status: 'created',
      customer: {
        name: customerName,
        phone: customerPhone,
        email: customerEmail,
        note: customerNote,
      },
      created: formatDateTime(),
    });

    return jsonResponse({
      success: true,
      order_id: order.id,
      amount,
      subtotal,
      discount,
      coupon,
      key_id: keyId,
    });
  } catch (err) {
    return jsonResponse(
      { success: false, msg: 'Razorpay order create failed: ' + (err?.message || 'network error') },
      502
    );
  }
}
