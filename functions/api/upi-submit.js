import {
  buildOrderWhatsAppText,
  buildOrderWhatsAppUrl,
  formatDateTime,
  jsonResponse,
  kvGetOrder,
  kvGetOrderIdByUtr,
  kvPutOrder,
  notifyOwnerEdge,
  readBody,
  resolveOrderPricing,
  sanitizeInput,
} from './_lib.js';

export async function onRequestPost({ request, env, waitUntil }) {
  const data = await readBody(request);
  const name = sanitizeInput(data.name);
  const phone = sanitizeInput(data.phone);
  const email = sanitizeInput(data.email);
  const note = sanitizeInput(data.note);
  const utrRaw = String(data.utr || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const pricing = resolveOrderPricing(data.amount, data.product || 'Service Payment', data.coupon, data.items);
  const { product, items, subtotal, discount, amount, coupon } = pricing;

  if (!name || name.length < 2) {
    return jsonResponse({ success: false, msg: 'Please enter your full name.' }, 400);
  }
  if (!phone || phone.replace(/\D/g, '').length < 10) {
    return jsonResponse({ success: false, msg: 'Please enter a valid 10-digit WhatsApp number.' }, 400);
  }
  if (!Number.isFinite(amount) || amount < 100) {
    return jsonResponse({ success: false, msg: 'Minimum payment amount is ₹100.' }, 400);
  }
  if (!utrRaw || utrRaw.length < 6 || utrRaw.length > 32) {
    return jsonResponse({ success: false, msg: 'Enter a valid UPI Transaction ID / 12-digit UTR number.' }, 400);
  }

  const incomingLast10 = phone.replace(/\D/g, '').slice(-10);
  const existingOrderId = await kvGetOrderIdByUtr(env, utrRaw);
  if (existingOrderId) {
    const existingOrder = await kvGetOrder(env, existingOrderId);
    if (existingOrder) {
      const existingLast10 = String(existingOrder.customer?.phone || '').replace(/\D/g, '').slice(-10);
      const sameClientAndAmount = Boolean(
        incomingLast10 && existingLast10 === incomingLast10 && Number(existingOrder.amount) === Number(amount)
      );
      if (!sameClientAndAmount) {
        return jsonResponse(
          {
            success: false,
            duplicate: true,
            msg: 'Ye UTR number pehle hi ek order mein use ho chuka hai! Har payment ke liye naya 12-digit UTR enter karein.',
          },
          409
        );
      }
      return jsonResponse({
        success: true,
        duplicate: true,
        order_id: existingOrderId,
        utr: utrRaw,
        amount: existingOrder.amount,
        subtotal: existingOrder.subtotal || existingOrder.amount,
        discount: existingOrder.discount || 0,
        coupon: existingOrder.coupon || '',
        product: existingOrder.product,
        status: existingOrder.status || 'pending_verification',
        created: existingOrder.created,
        download_token: existingOrder.download_token || null,
        license_key: existingOrder.license_key || null,
        license_plan: existingOrder.license_plan || null,
        license_expires_at: existingOrder.license_expires_at || null,
        whatsapp_url: buildOrderWhatsAppUrl(existingOrderId, existingOrder),
        whatsapp_text: buildOrderWhatsAppText(existingOrderId, existingOrder),
      });
    }
  }

  const orderId = 'upi_' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const created = formatDateTime();
  const newUpiOrder = {
    product,
    items,
    subtotal,
    discount,
    coupon,
    amount,
    method: 'upi',
    status: 'pending_verification',
    utr: utrRaw,
    customer: { name, phone, email, note },
    created,
  };

  await kvPutOrder(env, orderId, newUpiOrder);
  if (typeof waitUntil === 'function') {
    waitUntil(notifyOwnerEdge(env, orderId, newUpiOrder));
  } else {
    await notifyOwnerEdge(env, orderId, newUpiOrder);
  }

  return jsonResponse({
    success: true,
    order_id: orderId,
    utr: utrRaw,
    amount,
    subtotal,
    discount,
    coupon,
    product,
    status: 'pending_verification',
    created,
    whatsapp_url: buildOrderWhatsAppUrl(orderId, newUpiOrder),
    whatsapp_text: buildOrderWhatsAppText(orderId, newUpiOrder),
  });
}
