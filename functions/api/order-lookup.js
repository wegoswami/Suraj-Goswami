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
  kvGetOrdersByPhone,
  kvPutOrder,
} from './_lib.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = String(url.searchParams.get('q') || '').trim();
  if (!q || q.length < 6 || q.length > 64) {
    return jsonResponse({ success: false, msg: 'Enter a valid Order ID or 10-digit WhatsApp number.' }, 400);
  }

  const cleanDigits = q.replace(/\D/g, '');
  const isOrderIdQuery = /^(order_|upi_)[a-zA-Z0-9_-]{4,60}$/.test(q);
  const matches = [];

  if (isOrderIdQuery) {
    let ord = await kvGetOrder(env, q);
    if (q.startsWith('order_') && (!ord || ord.status !== 'paid')) {
      const paidItem = await fetchRazorpayOrderPayment(env, q);
      if (paidItem && paidItem.id) {
        if (!ord) {
          const rzpOrder = await fetchRazorpayOrder(env, q);
          const notes = rzpOrder?.notes || {};
          ord = {
            product: notes.product || 'Razorpay Payment',
            amount: rzpOrder?.amount ? Math.round(rzpOrder.amount / 100) : 0,
            subtotal: Number(notes.subtotal || 0) || (rzpOrder?.amount ? Math.round(rzpOrder.amount / 100) : 0),
            discount: Number(notes.discount || 0) || 0,
            coupon: notes.coupon && notes.coupon !== 'none' ? notes.coupon : '',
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
        const keySecret = String(env?.RAZORPAY_KEY_SECRET || '').trim();
        const licInfo = ord.license_key
          ? null
          : await issueProLicenseKey(keySecret, q, paidItem.id, ord.product, ord.items);
        ord = {
          ...ord,
          status: 'paid',
          payment_id: paidItem.id,
          payment_method: paidItem.method || 'razorpay',
          vpa: String(paidItem.vpa || paidItem.upi?.vpa || '').trim(),
          utr: String(acq.rrn || acq.upi_transaction_id || '').trim(),
          amount: Number(ord.amount) > 0 ? Number(ord.amount) : (paidItem.amount ? Math.round(Number(paidItem.amount) / 100) : 0),
          verified_at: ord.verified_at || formatDateTime(),
          download_token: ord.download_token || (await issueDownloadToken(keySecret, q, paidItem.id, ord.product)),
          license_key: ord.license_key || licInfo?.license_key || null,
          license_plan: ord.license_plan || licInfo?.license_plan || null,
          license_expires_at: ord.license_expires_at || licInfo?.license_expires_at || null,
        };
        await kvPutOrder(env, q, ord);
      }
    }
    if (ord) {
      matches.push([q, ord]);
    }
  } else if (cleanDigits.length >= 10) {
    const last10 = cleanDigits.slice(-10);
    const kvMatches = await kvGetOrdersByPhone(env, last10);
    for (const item of kvMatches) {
      matches.push(item);
    }
  } else {
    return jsonResponse({ success: false, msg: 'Enter full Order ID (order_... / upi_...) or 10-digit mobile number.' }, 400);
  }

  matches.sort((a, b) => String(b[1]?.created || '').localeCompare(String(a[1]?.created || '')));
  const results = matches.slice(0, 20).map(([id, o]) => ({
    order_id: id,
    status: o.status || 'created',
    payment_id: o.payment_id || '',
    utr: o.utr || '',
    payment_method: o.payment_method || o.method || 'razorpay',
    method: o.method || 'razorpay',
    product: o.product || 'Website / Service',
    items: Array.isArray(o.items) ? o.items : [],
    subtotal: o.subtotal || o.amount || 0,
    discount: o.discount || 0,
    coupon: o.coupon || '',
    amount: o.amount || 0,
    customer: {
      name: o.customer?.name || 'Client',
      phone: o.customer?.phone || '',
      note: o.customer?.note || '',
    },
    created: o.created || '',
    verified_at: o.verified_at || '',
    download_token: o.download_token || null,
    license_key: o.license_key || null,
    license_plan: o.license_plan || null,
    license_expires_at: o.license_expires_at || null,
    whatsapp_url: buildOrderWhatsAppUrl(id, o),
    whatsapp_text: buildOrderWhatsAppText(id, o),
  }));

  return jsonResponse({ success: true, orders: results });
}
