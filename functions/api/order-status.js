import {
  buildOrderWhatsAppText,
  buildOrderWhatsAppUrl,
  fetchRazorpayOrder,
  fetchRazorpayOrderPayment,
  formatDateTime,
  issueDownloadToken,
  issueProLicenseKey,
  jsonResponse,
  kvGetOrder,
  kvPutOrder,
  notifyOwnerEdge,
} from './_lib.js';

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const orderId = String(url.searchParams.get('order_id') || '').trim();
  if (!/^[a-zA-Z0-9_-]{6,64}$/.test(orderId)) {
    return jsonResponse({ success: false, msg: 'Invalid order_id' }, 400);
  }

  let order = await kvGetOrder(env, orderId);
  let autoFetched = false;

  if (orderId.startsWith('order_') && (!order || order.status !== 'paid')) {
    const paidItem = await fetchRazorpayOrderPayment(env, orderId);
    if (paidItem && paidItem.id) {
      if (!order) {
        const rzpOrder = await fetchRazorpayOrder(env, orderId);
        const notes = rzpOrder?.notes || {};
        order = {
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
      const acq = paidItem.acquirer_data || {};
      const utr = String(acq.rrn || acq.upi_transaction_id || '').trim();
      const vpa = String(paidItem.vpa || paidItem.upi?.vpa || '').trim();
      const amtInr = paidItem.amount ? Math.round(Number(paidItem.amount) / 100) : 0;
      const keySecret = String(env?.RAZORPAY_KEY_SECRET || '').trim();
      const dlToken = await issueDownloadToken(keySecret, orderId, paidItem.id, order.product);
      const licInfo = order.license_key
        ? null
        : await issueProLicenseKey(keySecret, orderId, paidItem.id, order.product, order.items);

      order = {
        ...order,
        amount: Number(order.amount) > 0 ? Number(order.amount) : amtInr,
        status: 'paid',
        payment_id: paidItem.id,
        payment_method: paidItem.method || order.payment_method || 'razorpay',
        vpa: vpa || order.vpa || '',
        utr: utr || order.utr || '',
        verified_at: order.verified_at || formatDateTime(),
        download_token: order.download_token || dlToken,
        license_key: order.license_key || licInfo?.license_key || null,
        license_plan: order.license_plan || licInfo?.license_plan || null,
        license_expires_at: order.license_expires_at || licInfo?.license_expires_at || null,
      };
      if (!order.owner_notified) {
        order.owner_notified = true;
        if (typeof waitUntil === 'function') {
          waitUntil(notifyOwnerEdge(env, orderId, order));
        } else {
          await notifyOwnerEdge(env, orderId, order);
        }
      }
      await kvPutOrder(env, orderId, order);
      autoFetched = true;
    }
  }

  if (!order) {
    return jsonResponse({ success: false, order_id: orderId, status: 'not_found' });
  }

  return jsonResponse({
    success: true,
    order_id: orderId,
    status: order.status || 'created',
    auto_fetched: autoFetched,
    payment_id: order.payment_id || '',
    payment_method: order.payment_method || order.method || 'razorpay',
    vpa: order.vpa || '',
    utr: order.utr || '',
    subtotal: order.subtotal || order.amount || 0,
    discount: order.discount || 0,
    coupon: order.coupon || '',
    items: Array.isArray(order.items) ? order.items : [],
    amount: order.amount || 0,
    product: order.product || 'Website / Service',
    method: order.method || 'razorpay',
    customer: order.customer || {},
    download_token: order.download_token || null,
    license_key: order.license_key || null,
    license_plan: order.license_plan || null,
    license_expires_at: order.license_expires_at || null,
    whatsapp_url: buildOrderWhatsAppUrl(orderId, order),
    whatsapp_text: buildOrderWhatsAppText(orderId, order),
    verified_at: order.verified_at || '',
  });
}
