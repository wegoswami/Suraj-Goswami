/* ============================================================
   SURAJ GOSWAMI DIGITAL — CLOUDFLARE PAGES EDGE HELPERS
   Pure Web Standards (Web Crypto + fetch + optional KV)
   ============================================================ */

export const MERCHANT_UPI_ID = 'suraj1461997-3@okhdfcbank';
export const MERCHANT_NAME = 'Suraj Goswami Digital';
export const OWNER_WHATSAPP_NUMBER = '917289056643';
export const SUPPORT_EMAIL = 'suraj@surajgoswami.pro';
export const SITE_ORIGIN = 'https://surajgoswami.pro';

export function escapeHtml(val) {
  return String(val == null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidCustomerEmail(val) {
  const s = String(val || '').trim().toLowerCase();
  if (!s || s.length > 120 || /[\r\n]/.test(s)) return false;
  if (s === SUPPORT_EMAIL) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export function maskEmail(val) {
  const s = String(val || '').trim();
  if (!isValidCustomerEmail(s)) return '';
  const [local, domain] = s.split('@');
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***@${domain}`;
}

export function buildCustomerPortalUrl(orderId, order, origin = SITE_ORIGIN) {
  const base = String(origin || SITE_ORIGIN).replace(/\/+$/, '');
  const qs = new URLSearchParams();
  if (order?.license_key) qs.set('key', String(order.license_key).toUpperCase());
  if (orderId) qs.set('order', String(orderId));
  const query = qs.toString();
  if (order?.license_key || isProSoftwareProduct(order?.product, order?.items)) {
    return `${base}/software.html${query ? '?' + query : ''}#my-pro-hub`;
  }
  return `${base}/payment.html${query ? '?' + query : ''}`;
}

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
    const rawCustEmail = String(order?.customer?.email || '').trim().toLowerCase();
    if (isValidCustomerEmail(rawCustEmail)) {
      const eRaw = await kv.get(`email:${rawCustEmail}`);
      const eList = eRaw ? JSON.parse(eRaw) : [];
      if (!eList.includes(orderId)) {
        eList.unshift(orderId);
        await kv.put(`email:${rawCustEmail}`, JSON.stringify(eList.slice(0, 20)));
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
        customer_email: isValidCustomerEmail(rawCustEmail) ? rawCustEmail : '',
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

export async function kvGetOrdersByEmail(env, rawEmail) {
  const kv = env?.SGD_ORDERS;
  const cleanEmail = String(rawEmail || '').trim().toLowerCase();
  if (!kv || !cleanEmail) return [];
  try {
    const raw = await kv.get(`email:${cleanEmail}`);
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

export function buildCustomerOrderEmailHtml(orderId, order, baseOrigin = SITE_ORIGIN) {
  const origin = String(baseOrigin || SITE_ORIGIN).replace(/\/+$/, '');
  const custName = escapeHtml(order?.customer?.name || 'Valued Customer');
  const product = escapeHtml(order?.product || 'Digital Service / Pro Software');
  const amt = Math.round(Number(order?.amount || 0));
  const payRef = escapeHtml(order?.payment_id || order?.utr || orderId);
  const portalUrl = buildCustomerPortalUrl(orderId, order, origin);
  const hasLic = Boolean(order?.license_key);
  const licKey = escapeHtml(order?.license_key || '');
  const planLabel = order?.license_plan === 'premium_monthly' ? 'Monthly Pro (30 Days)' : 'Yearly Pro (365 Days)';
  const expText = order?.license_expires_at
    ? escapeHtml(new Date(order.license_expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))
    : 'Active';

  const softwareBlock = hasLic
    ? `<div style="margin:20px 0;padding:18px;border-radius:12px;background:#0F172A;border:1px solid #10B981;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#10B981;margin-bottom:8px;">Your Pro License Key (PC &amp; Android)</div>
        <div style="font-family:monospace;font-size:20px;font-weight:800;letter-spacing:0.06em;color:#FFFFFF;background:#1E293B;padding:12px 14px;border-radius:8px;border:1px solid #334155;">${licKey}</div>
        <div style="margin-top:10px;font-size:13px;color:#CBD5E1;">Plan: <strong>${escapeHtml(planLabel)}</strong> &middot; Valid Until: <strong>${expText}</strong></div>
        <div style="margin-top:14px;font-size:13px;color:#94A3B8;line-height:1.5;">Open <strong>Settings &rarr; Pro Key</strong> inside Hybrid Anime AI (PC) or Anime Buddy (Android) and paste your key above to unlock Cloud AI, Vision, PDF Q&amp;A, Live Search &amp; Screen Control.</div>
        <div style="margin-top:16px;">
          <a href="${origin}/api/download-software?app=hybrid-anime-pc-exe" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 14px;border-radius:8px;background:#2563EB;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;">Download Windows Installer (.exe)</a>
          <a href="${origin}/api/download-software?app=hybrid-anime-pc-zip" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 14px;border-radius:8px;background:#1E293B;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;border:1px solid #334155;">Portable (.zip)</a>
          <a href="${origin}/api/download-software?app=anime-buddy-apk" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 14px;border-radius:8px;background:#059669;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;">Download Android App (.apk)</a>
        </div>
        <div style="margin-top:12px;font-size:12px;color:#94A3B8;">Automatic Future Updates: Whenever we publish a new app version, download the latest build anytime from the links above or inside your My Pro Hub.</div>
      </div>`
    : '';

  const themeBlock = order?.download_token
    ? `<div style="margin:18px 0;">
        <a href="${origin}/api/download-theme?token=${encodeURIComponent(order.download_token)}" style="display:inline-block;padding:12px 18px;border-radius:8px;background:#2563EB;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;">Download SurajRank Pro (ZIP)</a>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background:#0B1120;color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#11192B;border:1px solid #1E293B;border-radius:16px;overflow:hidden;">
    <div style="padding:24px 26px;background:linear-gradient(135deg,#1D4ED8,#4F46E5);color:#FFFFFF;">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;opacity:0.9;">Suraj Goswami Digital</div>
      <h1 style="margin:6px 0 4px;font-size:22px;">Order Confirmed &amp; Active</h1>
      <p style="margin:0;font-size:14px;opacity:0.92;">Hi ${custName}, thank you! Here is everything you need automatically.</p>
    </div>
    <div style="padding:24px 26px;">
      <table style="width:100%;border-collapse:collapse;font-size:14px;color:#E2E8F0;">
        <tr><td style="padding:8px 0;color:#94A3B8;">Product / Plan</td><td style="padding:8px 0;text-align:right;font-weight:700;">${product}</td></tr>
        <tr><td style="padding:8px 0;color:#94A3B8;">Order ID</td><td style="padding:8px 0;text-align:right;font-family:monospace;">${escapeHtml(orderId)}</td></tr>
        <tr><td style="padding:8px 0;color:#94A3B8;">Payment Ref</td><td style="padding:8px 0;text-align:right;font-family:monospace;">${payRef}</td></tr>
        <tr><td style="padding:8px 0;color:#94A3B8;">Amount Paid</td><td style="padding:8px 0;text-align:right;font-weight:800;color:#10B981;">&#8377;${amt.toLocaleString('en-IN')}</td></tr>
      </table>
      ${softwareBlock}
      ${themeBlock}
      <div style="margin-top:20px;text-align:center;">
        <a href="${escapeHtml(portalUrl)}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#0EA5E9;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;">Open My Pro Hub &amp; Latest Updates &rarr;</a>
      </div>
      <p style="margin:20px 0 0;font-size:12px;color:#94A3B8;line-height:1.6;">Bookmark your My Pro Hub link or save this email. You can recover your Pro Key and download future updates anytime using your email, Order ID, or Pro Key.<br>Support: <a href="https://wa.me/${OWNER_WHATSAPP_NUMBER}" style="color:#38BDF8;">WhatsApp +91 72890 56643</a> &middot; ${SUPPORT_EMAIL}</p>
    </div>
  </div>
</body>
</html>`;
}

export async function sendCustomerOrderEmail(env, orderId, order, baseOrigin = SITE_ORIGIN, overrideEmail = '') {
  const targetEmail = isValidCustomerEmail(overrideEmail)
    ? String(overrideEmail).trim().toLowerCase()
    : isValidCustomerEmail(order?.customer?.email)
      ? String(order.customer.email).trim().toLowerCase()
      : '';

  if (!targetEmail) {
    return { ok: false, configured: false, sent: false, reason: 'no_customer_email' };
  }

  const resendKey = String(env?.RESEND_API_KEY || '').trim();
  const brevoKey = String(env?.BREVO_API_KEY || '').trim();
  if (!resendKey && !brevoKey) {
    return { ok: false, configured: false, sent: false, reason: 'email_provider_not_configured' };
  }

  const subject = order?.license_key
    ? `Your Pro License Key & Downloads — ${order.product || 'Hybrid Anime AI / Anime Buddy'}`
    : `Order Confirmed (${orderId}) — Suraj Goswami Digital`;
  const html = buildCustomerOrderEmailHtml(orderId, order, baseOrigin);

  if (resendKey) {
    try {
      const fromAddr = String(env?.RESEND_FROM || '').trim() || `Suraj Goswami Digital <orders@surajgoswami.pro>`;
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [targetEmail],
          reply_to: SUPPORT_EMAIL,
          subject,
          html,
        }),
      });
      if (r.ok) {
        return { ok: true, configured: true, sent: true, to: targetEmail, provider: 'resend' };
      }
      const errData = await r.json().catch(() => null);
      return { ok: false, configured: true, sent: false, provider: 'resend', error: errData?.message || `HTTP ${r.status}` };
    } catch (err) {
      return { ok: false, configured: true, sent: false, provider: 'resend', error: err?.message || 'network_error' };
    }
  }

  if (brevoKey) {
    try {
      const senderEmail = String(env?.RESEND_FROM || '').match(/<([^>]+)>/)?.[1] || SUPPORT_EMAIL;
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: MERCHANT_NAME, email: senderEmail },
          to: [{ email: targetEmail, name: order?.customer?.name || 'Customer' }],
          subject,
          htmlContent: html,
        }),
      });
      if (r.ok) {
        return { ok: true, configured: true, sent: true, to: targetEmail, provider: 'brevo' };
      }
      return { ok: false, configured: true, sent: false, provider: 'brevo', error: `HTTP ${r.status}` };
    } catch (err) {
      return { ok: false, configured: true, sent: false, provider: 'brevo', error: err?.message || 'network_error' };
    }
  }

  return { ok: false, configured: false, sent: false };
}

export async function notifyOwnerEdge(env, orderId, order, baseOrigin = SITE_ORIGIN) {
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
  if (order?.status === 'paid' && !order?.email_sent && isValidCustomerEmail(order?.customer?.email)) {
    tasks.push(
      sendCustomerOrderEmail(env, orderId, order, baseOrigin).then(async (res) => {
        if (res && res.sent) {
          await kvPutOrder(env, orderId, { ...order, email_sent: true, email_sent_at: formatDateTime() });
        }
      }).catch(() => {})
    );
  }
  if (tasks.length) {
    await Promise.allSettled(tasks);
  }
}
