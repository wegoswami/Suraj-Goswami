/* ============================================================
   SURAJ GOSWAMI DIGITAL — CLOUDFLARE PAGES EDGE HELPERS
   Pure Web Standards (Web Crypto + fetch + optional KV)
   ============================================================ */

export const MERCHANT_UPI_ID = 'suraj1461997-3@okhdfcbank';
export const MERCHANT_NAME = 'Suraj Goswami Digital';
export const OWNER_WHATSAPP_NUMBER = '917289056643';

export const PROMO_COUPONS = {
  FIRST10: { pct: 10, label: '10% First Order Discount' },
  WELCOME10: { pct: 10, label: '10% Welcome Discount' },
};

export function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      ...extraHeaders,
    },
  });
}

export function sanitizeInput(val) {
  if (val === undefined || val === null) return '';
  return String(val)
    .replace(/<[^>]*>/g, '')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatDateTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
}

export async function readBody(request) {
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  try {
    if (ct.includes('application/json')) {
      const data = await request.json();
      return data && typeof data === 'object' ? data : {};
    }
    if (ct.includes('multipart/form-data') || ct.includes('application/x-www-form-urlencoded')) {
      const form = await request.formData();
      const obj = {};
      for (const [k, v] of form.entries()) {
        if (typeof v === 'string') obj[k] = v;
      }
      return obj;
    }
    const raw = await request.text();
    if (raw && raw.trim().startsWith('{')) {
      return JSON.parse(raw);
    }
    const params = new URLSearchParams(raw || '');
    const obj = {};
    for (const [k, v] of params.entries()) obj[k] = v;
    return obj;
  } catch {
    return {};
  }
}

export function resolveOrderPricing(rawAmount, rawProduct, rawCoupon, rawItems) {
  const product = sanitizeInput(rawProduct || 'Payment') || 'Payment';
  const couponCode = String(rawCoupon || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  let items = [];
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    items = rawItems
      .slice(0, 20)
      .map((it) => {
        const name = sanitizeInput(it?.name || 'Service Package').slice(0, 100);
        const qty = Math.max(1, Math.min(20, parseInt(it?.qty, 10) || 1));
        let price = Math.max(0, Math.round(Number(it?.price) || 0));
        const lowerName = name.toLowerCase();
        if (lowerName.includes('surajrank pro')) {
          price = 1999;
        } else if (lowerName.includes('hybrid anime') || lowerName.includes('anime buddy')) {
          price = lowerName.includes('monthly') ? 149 : lowerName.includes('yearly') ? 999 : price;
        }
        return { name, qty, price };
      })
      .filter((it) => it.price > 0);
  }

  let subtotal =
    items.length > 0
      ? items.reduce((sum, it) => sum + it.price * it.qty, 0)
      : Math.round(parseFloat(rawAmount || 0));

  const lowerProd = product.toLowerCase();
  if (items.length === 0 && lowerProd.includes('surajrank pro')) {
    subtotal = 1999;
  } else if (items.length === 0 && (lowerProd.includes('hybrid anime') || lowerProd.includes('anime buddy'))) {
    if (lowerProd.includes('monthly')) subtotal = 149;
    else if (lowerProd.includes('yearly')) subtotal = 999;
  }

  let discount = 0;
  let appliedCoupon = '';
  if (couponCode && PROMO_COUPONS[couponCode] && subtotal >= 200) {
    const pct = PROMO_COUPONS[couponCode].pct;
    discount = Math.round((subtotal * pct) / 100);
    if (subtotal - discount < 100) {
      discount = Math.max(0, subtotal - 100);
    }
    appliedCoupon = couponCode;
  }

  const amount = Math.max(0, subtotal - discount);
  return { product, items, subtotal, discount, amount, coupon: appliedCoupon };
}

export async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(String(message)));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqualStr(a, b) {
  const s1 = String(a || '').toLowerCase();
  const s2 = String(b || '').toLowerCase();
  if (!s1 || s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i++) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  }
  return diff === 0;
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function issueDownloadToken(secret, orderId, paymentId, product) {
  if (!secret || !String(product || '').toLowerCase().includes('surajrank')) return null;
  const payload = toBase64Url(
    JSON.stringify({
      o: orderId,
      p: paymentId,
      exp: Date.now() + 30 * 24 * 3600 * 1000,
    })
  );
  const sig = await hmacSha256Hex(secret, 'dl|' + payload);
  return `${payload}.${sig}`;
}

export function isProSoftwareProduct(product, items) {
  const haystack = [
    String(product || ''),
    ...(Array.isArray(items) ? items.map((i) => String(i?.name || '')) : []),
  ]
    .join(' ')
    .toLowerCase();
  return /hybrid\s*anime|anime\s*buddy|pro\s*key|software\s*license/.test(haystack);
}

export async function issueProLicenseKey(secret, orderId, paymentId, product, items) {
  if (!isProSoftwareProduct(product, items)) return null;
  const haystack = [
    String(product || ''),
    ...(Array.isArray(items) ? items.map((i) => String(i?.name || '')) : []),
  ]
    .join(' ')
    .toLowerCase();
  const isMonthly = haystack.includes('monthly');
  const licensePlan = isMonthly ? 'premium_monthly' : 'premium_yearly';
  const days = isMonthly ? 30 : 365;
  const digestHex = await hmacSha256Hex(secret || 'sgd-pro-license-v1', `evlic|${orderId}|${paymentId}|${licensePlan}`);
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pickChars = (offset, count) => {
    let out = '';
    for (let i = 0; i < count; i++) {
      const byteVal = parseInt(digestHex.slice((offset + i) * 2, (offset + i) * 2 + 2), 16) || 0;
      out += alphabet[byteVal % alphabet.length];
    }
    return out;
  };
  const g1 = pickChars(0, 4);
  const g2 = pickChars(4, 4);
  const g3 = pickChars(8, 4);
  const g4 = (isMonthly ? 'M' : 'Y') + pickChars(12, 3);
  const key = `EV-${g1}-${g2}-${g3}-${g4}`;
  const expiresAt = new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
  return {
    license_key: key,
    license_plan: licensePlan,
    license_days: days,
    license_expires_at: expiresAt,
  };
}

export async function verifyDownloadToken(secret, token) {
  if (!secret || !token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = await hmacSha256Hex(secret, 'dl|' + payload);
  if (!timingSafeEqualStr(expected, sig)) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(payload));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildOrderWhatsAppText(orderId, order) {
  const cust = order?.customer || {};
  const amt = Math.round(Number(order?.amount || 0));
  const ref = order?.payment_id || order?.utr || orderId;
  const method =
    order?.method === 'upi'
      ? `Direct UPI (${MERCHANT_UPI_ID})`
      : order?.payment_method === 'upi'
        ? `Razorpay UPI (${order?.vpa || 'Auto-Verified'})`
        : 'Razorpay Online';
  const status = order?.status === 'paid' ? 'PAID & VERIFIED' : 'UTR SUBMITTED (VERIFY)';

  const lines = [
    'NEW PAID ORDER — Suraj Goswami Digital',
    '--------------------------------',
    `Order ID: ${orderId}`,
    `Ref / Pay ID: ${ref}`,
    `Service: ${order?.product || 'Website / Service'}`,
    order?.license_key ? `Pro License Key: ${order.license_key} (${order.license_plan === 'premium_monthly' ? 'Monthly' : 'Yearly'})` : '',
    order?.coupon && order?.discount > 0 ? `Coupon (${order.coupon}): -₹${Number(order.discount).toLocaleString('en-IN')}` : '',
    `Amount: ₹${amt.toLocaleString('en-IN')}`,
    `Method: ${method}`,
    `Status: ${status}`,
    `Client Name: ${cust.name || 'Customer'}`,
    `WhatsApp: ${cust.phone || 'Not provided'}`,
    cust.email ? `Email: ${cust.email}` : '',
    cust.note ? `Note: ${cust.note}` : '',
    `Time: ${order?.verified_at || order?.created || formatDateTime()}`,
  ].filter(Boolean);

  return lines.join('\n');
}

export function buildOrderWhatsAppUrl(orderId, order) {
  return `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(buildOrderWhatsAppText(orderId, order))}`;
}

export function razorpayAuthHeader(env) {
  const keyId = String(env?.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(env?.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return '';
  return 'Basic ' + btoa(`${keyId}:${keySecret}`);
}

export async function fetchRazorpayOrder(env, orderId) {
  const auth = razorpayAuthHeader(env);
  if (!auth || !orderId || !orderId.startsWith('order_')) return null;
  try {
    const resp = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
      method: 'GET',
      headers: { Authorization: auth },
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  }
}

export async function fetchRazorpayOrderPayment(env, orderId) {
  const auth = razorpayAuthHeader(env);
  if (!auth || !orderId || !orderId.startsWith('order_')) return null;
  try {
    const resp = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`, {
      method: 'GET',
      headers: { Authorization: auth },
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    return items.find((p) => p && p.status === 'captured') || items.find((p) => p && p.status === 'authorized') || null;
  } catch {
    return null;
  }
}

// Optional Cloudflare KV persistence (bind KV namespace as SGD_ORDERS in Cloudflare Pages)
export async function kvGetOrder(env, orderId) {
  const kv = env?.SGD_ORDERS;
  if (!kv || !orderId) return null;
  try {
    const raw = await kv.get(`order:${orderId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function kvPutOrder(env, orderId, order) {
  const kv = env?.SGD_ORDERS;
  if (!kv || !orderId || !order) return;
  try {
    await kv.put(`order:${orderId}`, JSON.stringify(order));
    const phoneDigits = String(order?.customer?.phone || '').replace(/\D/g, '');
    if (phoneDigits.length >= 10) {
      const last10 = phoneDigits.slice(-10);
      const listRaw = await kv.get(`phone:${last10}`);
      const list = listRaw ? JSON.parse(listRaw) : [];
      if (!list.includes(orderId)) {
        list.unshift(orderId);
        await kv.put(`phone:${last10}`, JSON.stringify(list.slice(0, 20)));
      }
    }
    if (order.utr) {
      await kv.put(`utr:${String(order.utr).toUpperCase()}`, orderId);
    }
    if (order.license_key) {
      const licRecord = {
        key: String(order.license_key).toUpperCase(),
        plan: order.license_plan || 'premium_yearly',
        tier: 'premium',
        order_id: orderId,
        product: order.product || 'Pro Software License',
        expires_at: order.license_expires_at || '',
        customer_name: order?.customer?.name || 'Customer',
        status: 'active',
        created_at: order.verified_at || order.created || formatDateTime(),
      };
      await kv.put(`lic:${licRecord.key}`, JSON.stringify(licRecord));
    }
  } catch {
    // Non-fatal
  }
}

export async function kvGetLicense(env, rawKey) {
  const kv = env?.SGD_ORDERS;
  const cleanKey = String(rawKey || '').trim().toUpperCase();
  if (!kv || !cleanKey) return null;
  try {
    const raw = await kv.get(`lic:${cleanKey}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function kvGetOrderIdByUtr(env, utr) {
  const kv = env?.SGD_ORDERS;
  if (!kv || !utr) return null;
  try {
    return await kv.get(`utr:${String(utr).toUpperCase()}`);
  } catch {
    return null;
  }
}

export async function kvGetOrdersByPhone(env, last10) {
  const kv = env?.SGD_ORDERS;
  if (!kv || !last10) return [];
  try {
    const raw = await kv.get(`phone:${last10}`);
    const ids = raw ? JSON.parse(raw) : [];
    const results = [];
    for (const id of ids.slice(0, 20)) {
      const ord = await kvGetOrder(env, id);
      if (ord) results.push([id, ord]);
    }
    return results;
  } catch {
    return [];
  }
}

export async function notifyOwnerEdge(env, orderId, order) {
  const text = buildOrderWhatsAppText(orderId, order);
  const tasks = [];
  const callMeBotKey = String(env?.CALLMEBOT_APIKEY || '').trim();
  if (callMeBotKey) {
    tasks.push(
      fetch(
        `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(OWNER_WHATSAPP_NUMBER)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(callMeBotKey)}`
      ).catch(() => {})
    );
  }
  const webhookUrl = String(env?.ORDER_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    tasks.push(
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'order_update', order_id: orderId, order, whatsapp_text: text }),
      }).catch(() => {})
    );
  }
  if (tasks.length) {
    await Promise.allSettled(tasks);
  }
}
