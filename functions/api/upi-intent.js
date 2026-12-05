import {
  formatDateTime,
  jsonResponse,
  kvGetOrder,
  kvPutOrder,
  readBody,
  resolveOrderPricing,
  sanitizeInput,
} from './_lib.js';

export async function onRequestPost({ request, env }) {
  const data = await readBody(request);
  const name = sanitizeInput(data.name || '') || 'Direct UPI Client';
  const phone = sanitizeInput(data.phone || '');
  const email = sanitizeInput(data.email || '');
  const note = sanitizeInput(data.note || '');
  const pricing = resolveOrderPricing(data.amount, data.product || 'Service Payment', data.coupon, data.items);
  const { product, items, subtotal, discount, amount, coupon } = pricing;

  if (!Number.isFinite(amount) || amount < 100) {
    return jsonResponse({ success: false, msg: 'Invalid amount' }, 400);
  }

  const requestedId = String(data.order_id || '').trim();
  const existing = /^upi_[a-zA-Z0-9_-]{6,48}$/.test(requestedId) ? await kvGetOrder(env, requestedId) : null;
  const orderId = existing && existing.status !== 'paid'
    ? requestedId
    : 'upi_' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);

  const created = existing?.created || formatDateTime();
  const order = {
    ...(existing || {}),
    product,
    items,
    subtotal,
    discount,
    coupon,
    amount,
    method: 'upi',
    status: existing?.status || 'awaiting_payment',
    customer: { name, phone, email, note },
    created,
  };
  await kvPutOrder(env, orderId, order);

  return jsonResponse({
    success: true,
    order_id: orderId,
    status: order.status,
    amount,
    subtotal,
    discount,
    coupon,
    product,
  });
}
