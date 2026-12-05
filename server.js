import express from 'express';
import multer from 'multer';
import QRCode from 'qrcode';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Auto-load local .env file if present (Node 22 built-in loader)
const LOCAL_ENV_PATH = path.join(__dirname, '.env');
if (fs.existsSync(LOCAL_ENV_PATH) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(LOCAL_ENV_PATH);
  } catch (err) {
    console.warn('Warning: could not parse .env file:', err.message);
  }
}

const PUBLIC_DIR = path.join(__dirname, 'public_html');
const DATA_DIR = path.join(__dirname, 'data');
const DOWNLOAD_ZIP_PATH = path.join(PUBLIC_DIR, 'assets', 'downloads', 'surajrank-pro.zip');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MERCHANT_UPI_ID = 'suraj1461997-3@okhdfcbank';
const MERCHANT_NAME = 'Suraj Goswami Digital';
const OWNER_WHATSAPP_NUMBER = '917289056643';

// Private secrets read strictly from process.env (ephemeral signing key fallback for sessions)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_USERNAME_ENV = (process.env.ADMIN_USERNAME || 'suraj goswami').trim().toLowerCase();
const ADMIN_PASSWORD_ENV = process.env.ADMIN_PASSWORD || '';
const ADMIN_SECRET_TOKEN_ENV = process.env.ADMIN_SECRET_TOKEN || '';
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const upload = multer();

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// CORS only for public contact/lead submission endpoints (never wildcard on authenticated routes)
app.use(['/api/contact', '/assets/php/contact.php', '/api/save-lead', '/assets/php/save-lead.php'], (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Security headers (preserve preview iframe compatibility by omitting X-Frame-Options)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// ─── Sliding-Window Rate Limiter (Brute-Force & Spam Shield) ─────────────────
const rateBuckets = new Map();
function createRateLimiter(windowMs, maxRequests, errorMessage) {
  return (req, res, next) => {
    const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket || now - bucket.start > windowMs) {
      bucket = { start: now, count: 0 };
    }
    bucket.count += 1;
    rateBuckets.set(key, bucket);
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets.entries()) {
        if (now - v.start > windowMs) rateBuckets.delete(k);
      }
    }
    if (bucket.count > maxRequests) {
      return res.status(429).json({ success: false, message: errorMessage, msg: errorMessage });
    }
    next();
  };
}

const authRateLimit = createRateLimiter(
  15 * 60 * 1000,
  12,
  'Too many authentication attempts. Please wait 15 minutes before trying again.'
);
const publicWriteRateLimit = createRateLimiter(
  10 * 60 * 1000,
  25,
  'Too many submissions from your connection. Please wait a few minutes.'
);

const lookupRateLimit = createRateLimiter(
  10 * 60 * 1000,
  40,
  'Too many order lookup requests. Please wait a few minutes.'
);

app.use(['/api/admin/login', '/api/admin/claim'], authRateLimit);
app.use(['/api/order-lookup', '/assets/php/order-lookup.php', '/api/resend-license-email'], lookupRateLimit);
app.use(['/api/contact', '/assets/php/contact.php', '/api/save-lead', '/assets/php/save-lead.php', '/api/create-order', '/assets/php/create-order.php', '/api/upi-submit', '/assets/php/upi-submit.php', '/api/upi-intent', '/assets/php/upi-intent.php'], publicWriteRateLimit);

// ─── Data Persistence Helpers (in-memory + server-side JSON store) ───────────
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadJsonStore(filename, fallback) {
  const filePath = path.join(DATA_DIR, filename);
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch (err) {
    console.warn(`Warning: failed to read ${filename}:`, err.message);
  }
  return fallback;
}

function saveJsonStore(filename, data) {
  try {
    ensureDataDir();
    fs.writeFileSync(
      path.join(DATA_DIR, filename),
      JSON.stringify(data, null, 4),
      'utf-8'
    );
  } catch (err) {
    console.warn(`Warning: failed to persist ${filename}:`, err.message);
  }
}

let leadsStore = loadJsonStore('leads.json', []);
if (!Array.isArray(leadsStore)) leadsStore = [];

let ordersStore = loadJsonStore('orders.json', {});
if (!ordersStore || typeof ordersStore !== 'object' || Array.isArray(ordersStore)) {
  ordersStore = {};
}

let tokensStore = loadJsonStore('downloads-tokens.json', {});
if (!tokensStore || typeof tokensStore !== 'object' || Array.isArray(tokensStore)) {
  tokensStore = {};
}

let licensesStore = loadJsonStore('licenses.json', {});
if (!licensesStore || typeof licensesStore !== 'object' || Array.isArray(licensesStore)) {
  licensesStore = {};
}

let adminAuthStore = loadJsonStore('admin-auth.json', {});
if (!adminAuthStore || typeof adminAuthStore !== 'object' || Array.isArray(adminAuthStore)) {
  adminAuthStore = {};
}

// ─── Auth & Crypto Helpers ───────────────────────────────────────────────────
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPasswordHash(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf);
}

function timingSafeCompareStr(a, b) {
  const aBuf = Buffer.from(String(a || ''), 'utf8');
  const bBuf = Buffer.from(String(b || ''), 'utf8');
  if (aBuf.length !== bBuf.length || aBuf.length === 0) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function issueSessionToken(username) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!timingSafeCompareStr(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function requireAdminAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Unauthorized', msg: 'Unauthorized' });
  }
  const session = verifySessionToken(token);
  if (session) {
    req.adminUser = session.sub;
    return next();
  }
  if (ADMIN_SECRET_TOKEN_ENV && timingSafeCompareStr(token, ADMIN_SECRET_TOKEN_ENV)) {
    req.adminUser = 'api-token';
    return next();
  }
  return res.status(403).json({ success: false, message: 'Unauthorized', msg: 'Unauthorized' });
}

// ─── Input & Path Helpers ────────────────────────────────────────────────────
function sanitizeInput(val) {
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

function formatDateTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function makeSlug(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveInsideDir(baseDir, targetRelativePath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, targetRelativePath);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

// ─── Admin Authentication Routes (Server-Side Verified) ──────────────────────

app.get('/api/admin/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const configured = Boolean(ADMIN_PASSWORD_ENV || adminAuthStore.passwordHash);
  return res.json({ configured });
});

app.post('/api/admin/claim', (req, res) => {
  if (ADMIN_PASSWORD_ENV || adminAuthStore.passwordHash) {
    return res.status(403).json({
      success: false,
      message: 'Admin account is already configured.',
    });
  }

  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!username || username.length < 2) {
    return res.status(400).json({ success: false, message: 'Enter a valid username.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
  }

  adminAuthStore = {
    username,
    passwordHash: hashPassword(password),
    claimedAt: formatDateTime(),
  };
  saveJsonStore('admin-auth.json', adminAuthStore);

  const token = issueSessionToken(username);
  return res.json({ success: true, token, username });
});

app.post('/api/admin/login', (req, res) => {
  const configured = Boolean(ADMIN_PASSWORD_ENV || adminAuthStore.passwordHash);
  if (!configured) {
    return res.status(409).json({
      success: false,
      needsSetup: true,
      message: 'Admin password not yet set. Please complete initial setup.',
    });
  }

  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  let isValid = false;
  if (ADMIN_PASSWORD_ENV) {
    isValid =
      timingSafeCompareStr(username, ADMIN_USERNAME_ENV) &&
      timingSafeCompareStr(password, ADMIN_PASSWORD_ENV);
  } else if (adminAuthStore.passwordHash) {
    isValid =
      timingSafeCompareStr(username, adminAuthStore.username || ADMIN_USERNAME_ENV) &&
      verifyPasswordHash(password, adminAuthStore.passwordHash);
  }

  if (!isValid) {
    return res.status(401).json({ success: false, message: 'Wrong username or password!' });
  }

  const token = issueSessionToken(username);
  return res.json({ success: true, token, username });
});

app.post('/api/admin/change-password', requireAdminAuth, (req, res) => {
  if (ADMIN_PASSWORD_ENV) {
    return res.status(400).json({
      success: false,
      message: 'Password is managed via the ADMIN_PASSWORD environment secret.',
    });
  }

  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'Minimum 6 characters chahiye!' });
  }

  const currentUser = adminAuthStore.username || req.adminUser || ADMIN_USERNAME_ENV;
  adminAuthStore = {
    username: currentUser,
    passwordHash: hashPassword(newPassword),
    updatedAt: formatDateTime(),
  };
  saveJsonStore('admin-auth.json', adminAuthStore);
  return res.json({ success: true, message: 'Password update ho gaya!' });
});

// ─── Public Payment Config & UPI Helpers ─────────────────────────────────────
function buildUpiUri(amountVal, noteVal) {
  const rawAmount = parseFloat(String(amountVal || '0'));
  const amount = Number.isFinite(rawAmount) && rawAmount >= 1 && rawAmount <= 1000000
    ? Math.round(rawAmount * 100) / 100
    : 0;
  const noteRaw = sanitizeInput(noteVal || 'Service Payment').slice(0, 60);

  const params = new URLSearchParams({
    pa: MERCHANT_UPI_ID,
    pn: MERCHANT_NAME,
    tn: noteRaw || 'Service Payment',
    cu: 'INR',
  });
  if (amount > 0) {
    params.set('am', String(amount));
  }
  return `upi://pay?${params.toString()}`;
}

app.get('/api/payment-config', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.json({
    keyId: RAZORPAY_KEY_ID || '',
    configured: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
    upiId: MERCHANT_UPI_ID,
    merchantName: MERCHANT_NAME,
  });
});

app.get('/api/upi-qr', async (req, res) => {
  const upiUri = buildUpiUri(req.query?.amount, req.query?.note || req.query?.plan);
  const format = String(req.query?.format || 'png').toLowerCase();

  try {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (format === 'json') {
      const dataUrl = await QRCode.toDataURL(upiUri, {
        width: 240,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#0B1220', light: '#FFFFFF' },
      });
      return res.json({ success: true, dataUrl, upiUri });
    }
    const pngBuffer = await QRCode.toBuffer(upiUri, {
      type: 'png',
      margin: 2,
      width: 240,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B1220', light: '#FFFFFF' },
    });
    res.setHeader('Content-Type', 'image/png');
    return res.send(pngBuffer);
  } catch (err) {
    return res.status(500).send('QR generation failed');
  }
});

// ─── WhatsApp Order Formatting & Optional Server Alert Dispatch ──────────────
function buildOrderWhatsAppText(orderId, order) {
  const o = order || {};
  const c = o.customer || {};
  const amt = Number(o.amount) || 0;
  const ref = o.payment_id || o.utr || orderId;
  const methodLabel = o.method === 'upi' ? `Direct UPI (${MERCHANT_UPI_ID})` : 'Razorpay Online';
  const statusLabel = o.status === 'paid' ? 'PAID & VERIFIED' : 'UTR SUBMITTED (VERIFY)';

  return [
    'NEW PAID ORDER — Suraj Goswami Digital',
    '--------------------------------',
    `Order ID: ${orderId}`,
    `Ref / Pay ID: ${ref}`,
    `Service: ${o.product || 'Website / Service'}`,
    o.license_key ? `Pro License Key: ${o.license_key} (${o.license_plan === 'premium_monthly' ? 'Monthly' : 'Yearly'})` : '',
    o.coupon && Number(o.discount) > 0 ? `Coupon (${o.coupon}): -Rs. ${Number(o.discount).toLocaleString('en-IN')}` : '',
    `Amount: Rs. ${amt.toLocaleString('en-IN')}`,
    `Method: ${methodLabel}`,
    `Status: ${statusLabel}`,
    `Client Name: ${c.name || 'Customer'}`,
    `WhatsApp: ${c.phone || 'Not provided'}`,
    c.email ? `Email: ${c.email}` : '',
    c.note ? `Note: ${c.note}` : '',
    `Time: ${o.verified_at || o.created || formatDateTime()}`,
  ].filter(Boolean).join('\n');
}

function buildOrderWhatsAppUrl(orderId, order) {
  const text = buildOrderWhatsAppText(orderId, order);
  return `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

async function notifyOwnerWhatsApp(orderId, order) {
  const text = buildOrderWhatsAppText(orderId, order);

  // 1. Meta WhatsApp Cloud API (if configured in environment secrets)
  const waToken = process.env.WHATSAPP_CLOUD_TOKEN || '';
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  const waRecipient = process.env.OWNER_WHATSAPP_TO || OWNER_WHATSAPP_NUMBER;
  if (waToken && waPhoneId) {
    try {
      await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(waPhoneId)}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${waToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: waRecipient,
          type: 'text',
          text: { body: text },
        }),
      });
    } catch (err) {
      console.warn('WhatsApp Cloud API notify failed:', err.message);
    }
  }

  // 2. CallMeBot free personal WhatsApp alert (if CALLMEBOT_APIKEY is configured)
  const cmbKey = process.env.CALLMEBOT_APIKEY || '';
  if (cmbKey) {
    try {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent('+' + OWNER_WHATSAPP_NUMBER)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(cmbKey)}`;
      await fetch(url);
    } catch (err) {
      console.warn('CallMeBot WhatsApp notify failed:', err.message);
    }
  }

  // 3. Optional custom webhook (Zapier / Make / n8n / WhatsApp gateway)
  const webhookUrl = process.env.ORDER_WEBHOOK_URL || '';
  if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'order_payment_received',
          orderId,
          order,
          whatsappText: text,
          whatsappUrl: buildOrderWhatsAppUrl(orderId, order),
        }),
      });
    } catch (err) {
      console.warn('Order webhook notify failed:', err.message);
    }
  }
}

const SUPPORT_EMAIL_ADDR = 'suraj@surajgoswami.pro';
const SITE_ORIGIN_URL = 'https://surajgoswami.pro';

function escapeHtmlEmail(val) {
  return String(val == null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidCustomerEmail(val) {
  const s = String(val || '').trim().toLowerCase();
  if (!s || s.length > 120 || /[\r\n]/.test(s)) return false;
  if (s === SUPPORT_EMAIL_ADDR) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function maskEmailAddr(val) {
  const s = String(val || '').trim();
  if (!isValidCustomerEmail(s)) return '';
  const [local, domain] = s.split('@');
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***@${domain}`;
}

function buildCustomerPortalUrl(orderId, order, origin = SITE_ORIGIN_URL) {
  const base = String(origin || SITE_ORIGIN_URL).replace(/\/+$/, '');
  const qs = new URLSearchParams();
  if (order?.license_key) qs.set('key', String(order.license_key).toUpperCase());
  if (orderId) qs.set('order', String(orderId));
  const query = qs.toString();
  const isSw = Boolean(order?.license_key) || /hybrid\s*anime|anime\s*buddy|pro\s*key|software\s*license/.test(String(order?.product || '').toLowerCase());
  if (isSw) {
    return `${base}/software.html${query ? '?' + query : ''}#my-pro-hub`;
  }
  return `${base}/payment.html${query ? '?' + query : ''}`;
}

function buildCustomerOrderEmailHtml(orderId, order, baseOrigin = SITE_ORIGIN_URL) {
  const origin = String(baseOrigin || SITE_ORIGIN_URL).replace(/\/+$/, '');
  const custName = escapeHtmlEmail(order?.customer?.name || 'Valued Customer');
  const product = escapeHtmlEmail(order?.product || 'Digital Service / Pro Software');
  const amt = Math.round(Number(order?.amount || 0));
  const payRef = escapeHtmlEmail(order?.payment_id || order?.utr || orderId);
  const portalUrl = buildCustomerPortalUrl(orderId, order, origin);
  const hasLic = Boolean(order?.license_key);
  const licKey = escapeHtmlEmail(order?.license_key || '');
  const planLabel = order?.license_plan === 'premium_monthly' ? 'Monthly Pro (30 Days)' : 'Yearly Pro (365 Days)';
  const expText = order?.license_expires_at
    ? escapeHtmlEmail(new Date(order.license_expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))
    : 'Active';

  const softwareBlock = hasLic
    ? `<div style="margin:20px 0;padding:18px;border-radius:12px;background:#0F172A;border:1px solid #10B981;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#10B981;margin-bottom:8px;">Your Pro License Key (PC &amp; Android)</div>
        <div style="font-family:monospace;font-size:20px;font-weight:800;letter-spacing:0.06em;color:#FFFFFF;background:#1E293B;padding:12px 14px;border-radius:8px;border:1px solid #334155;">${licKey}</div>
        <div style="margin-top:10px;font-size:13px;color:#CBD5E1;">Plan: <strong>${escapeHtmlEmail(planLabel)}</strong> &middot; Valid Until: <strong>${expText}</strong></div>
        <div style="margin-top:14px;font-size:13px;color:#94A3B8;line-height:1.5;">Open <strong>Settings &rarr; Pro Key</strong> inside Hybrid Anime AI (PC) or Anime Buddy (Android) and paste your key above.</div>
        <div style="margin-top:16px;">
          <a href="${origin}/api/download-software?app=hybrid-anime-pc-exe" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 14px;border-radius:8px;background:#2563EB;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;">Download Windows Installer (.exe)</a>
          <a href="${origin}/api/download-software?app=hybrid-anime-pc-zip" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 14px;border-radius:8px;background:#1E293B;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;border:1px solid #334155;">Portable (.zip)</a>
          <a href="${origin}/api/download-software?app=anime-buddy-apk" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 14px;border-radius:8px;background:#059669;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;">Download Android App (.apk)</a>
        </div>
        <div style="margin-top:12px;font-size:12px;color:#94A3B8;">Future updates always stream automatically from these same links and inside your My Pro Hub.</div>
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
        <tr><td style="padding:8px 0;color:#94A3B8;">Order ID</td><td style="padding:8px 0;text-align:right;font-family:monospace;">${escapeHtmlEmail(orderId)}</td></tr>
        <tr><td style="padding:8px 0;color:#94A3B8;">Payment Ref</td><td style="padding:8px 0;text-align:right;font-family:monospace;">${payRef}</td></tr>
        <tr><td style="padding:8px 0;color:#94A3B8;">Amount Paid</td><td style="padding:8px 0;text-align:right;font-weight:800;color:#10B981;">&#8377;${amt.toLocaleString('en-IN')}</td></tr>
      </table>
      ${softwareBlock}
      ${themeBlock}
      <div style="margin-top:20px;text-align:center;">
        <a href="${escapeHtmlEmail(portalUrl)}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#0EA5E9;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;">Open My Pro Hub &amp; Latest Updates &rarr;</a>
      </div>
      <p style="margin:20px 0 0;font-size:12px;color:#94A3B8;line-height:1.6;">Support: <a href="https://wa.me/${OWNER_WHATSAPP_NUMBER}" style="color:#38BDF8;">WhatsApp +91 72890 56643</a> &middot; ${SUPPORT_EMAIL_ADDR}</p>
    </div>
  </div>
</body>
</html>`;
}

async function sendCustomerOrderEmail(orderId, order, baseOrigin = SITE_ORIGIN_URL, overrideEmail = '') {
  const targetEmail = isValidCustomerEmail(overrideEmail)
    ? String(overrideEmail).trim().toLowerCase()
    : isValidCustomerEmail(order?.customer?.email)
      ? String(order.customer.email).trim().toLowerCase()
      : '';

  if (!targetEmail) {
    return { ok: false, configured: false, sent: false, reason: 'no_customer_email' };
  }

  const resendKey = String(process.env.RESEND_API_KEY || '').trim();
  const brevoKey = String(process.env.BREVO_API_KEY || '').trim();
  if (!resendKey && !brevoKey) {
    return { ok: false, configured: false, sent: false, reason: 'email_provider_not_configured' };
  }

  const subject = order?.license_key
    ? `Your Pro License Key & Downloads — ${order.product || 'Hybrid Anime AI / Anime Buddy'}`
    : `Order Confirmed (${orderId}) — Suraj Goswami Digital`;
  const html = buildCustomerOrderEmailHtml(orderId, order, baseOrigin);

  if (resendKey) {
    try {
      const fromAddr = String(process.env.RESEND_FROM || '').trim() || 'Suraj Goswami Digital <orders@surajgoswami.pro>';
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [targetEmail],
          reply_to: SUPPORT_EMAIL_ADDR,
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
      const senderEmail = String(process.env.RESEND_FROM || '').match(/<([^>]+)>/)?.[1] || SUPPORT_EMAIL_ADDR;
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

// ─── Migrated PHP Endpoints ──────────────────────────────────────────────────

// POST /api/contact (and legacy /assets/php/contact.php)
app.post(['/api/contact', '/assets/php/contact.php'], upload.none(), (req, res) => {
  const name = sanitizeInput(req.body?.name);
  const email = sanitizeInput(req.body?.email);
  const phone = sanitizeInput(req.body?.phone);
  const service = sanitizeInput(req.body?.service);
  const budget = sanitizeInput(req.body?.budget);
  const message = sanitizeInput(req.body?.message);

  if (!name || !email || !message) {
    return res.json({ success: false, message: 'Required fields missing' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.json({ success: false, message: 'Invalid email' });
  }

  let newId = 1;
  for (const l of leadsStore) {
    if (typeof l.id === 'number' && l.id >= newId) {
      newId = l.id + 1;
    }
  }

  leadsStore.push({
    id: newId,
    name,
    email,
    ph: phone,
    sv: service || 'General Enquiry',
    bg: budget,
    st: 'hot',
    dt: formatDateTime(),
    mg: message,
  });

  saveJsonStore('leads.json', leadsStore);
  return res.json({ success: true, message: 'Message sent successfully!' });
});

// POST /api/save-lead (and legacy /assets/php/save-lead.php)
app.post(['/api/save-lead', '/assets/php/save-lead.php'], upload.none(), (req, res) => {
  const name = sanitizeInput(req.body?.name);
  const email = sanitizeInput(req.body?.email);
  const phone = sanitizeInput(req.body?.phone);
  const service = sanitizeInput(req.body?.service);
  const message = sanitizeInput(req.body?.message);
  const budget = sanitizeInput(req.body?.budget);

  if (!name || !message) {
    return res.json({ success: false, message: 'Required fields missing' });
  }

  let newId = 1;
  for (const l of leadsStore) {
    if (typeof l.id === 'number' && l.id >= newId) {
      newId = l.id + 1;
    }
  }

  leadsStore.push({
    id: newId,
    name,
    email,
    ph: phone,
    sv: service || 'General Enquiry',
    bg: budget,
    st: 'hot',
    dt: formatDateTime(),
    mg: message,
  });

  saveJsonStore('leads.json', leadsStore);
  return res.json({ success: true, message: 'Lead saved' });
});

// GET /api/leads (and legacy /assets/php/leads.php, Admin authenticated)
app.get(['/api/leads', '/assets/php/leads.php'], requireAdminAuth, (req, res) => {
  const sorted = [...leadsStore].sort((a, b) => (b.id || 0) - (a.id || 0));
  return res.json({ success: true, leads: sorted });
});

// POST /api/leads (and legacy /assets/php/leads.php, Admin authenticated)
app.post(['/api/leads', '/assets/php/leads.php'], requireAdminAuth, (req, res) => {
  const data = req.body || {};
  const action = String(data.action || '');

  if (action === 'update_status') {
    const id = parseInt(data.id, 10) || 0;
    const allowedStatuses = new Set(['hot', 'warm', 'converted', 'cold']);
    const status = allowedStatuses.has(String(data.status)) ? String(data.status) : 'hot';
    leadsStore = leadsStore.map((l) => (l.id === id ? { ...l, st: status } : l));
    saveJsonStore('leads.json', leadsStore);
    return res.json({ success: true });
  }

  if (action === 'delete') {
    const id = parseInt(data.id, 10) || 0;
    leadsStore = leadsStore.filter((l) => l.id !== id);
    saveJsonStore('leads.json', leadsStore);
    return res.json({ success: true });
  }

  if (action === 'add') {
    let newId = 1;
    for (const l of leadsStore) {
      if (typeof l.id === 'number' && l.id >= newId) {
        newId = l.id + 1;
      }
    }
    leadsStore.push({
      id: newId,
      name: sanitizeInput(data.name),
      ph: sanitizeInput(data.ph),
      sv: sanitizeInput(data.sv),
      bg: sanitizeInput(data.bg),
      st: 'hot',
      dt: formatDateTime(),
      mg: sanitizeInput(data.mg),
    });
    saveJsonStore('leads.json', leadsStore);
    return res.json({ success: true });
  }

  return res.json({ success: false, message: 'Unknown action' });
});

// ─── Coupon & Itemized Pricing Helper ────────────────────────────────────────
const PROMO_COUPONS = {
  FIRST10: { pct: 10, label: '10% First Order Discount' },
  WELCOME10: { pct: 10, label: '10% Welcome Discount' },
};

function resolveOrderPricing(rawAmount, rawProduct, rawCoupon, rawItems) {
  const product = sanitizeInput(rawProduct || 'Payment') || 'Payment';
  const couponCode = String(rawCoupon || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  let items = [];
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    items = rawItems.slice(0, 20).map((it) => {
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
    }).filter((it) => it.price > 0);
  }

  let subtotal = items.length > 0
    ? items.reduce((sum, it) => sum + (it.price * it.qty), 0)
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

// POST /api/create-order (and legacy /assets/php/create-order.php)
app.post(['/api/create-order', '/assets/php/create-order.php'], async (req, res) => {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    return res.json({
      success: false,
      msg: 'Server not configured: RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing in environment',
    });
  }

  const data = req.body || {};
  const customerName = sanitizeInput(data.name || '');
  const customerPhone = sanitizeInput(data.phone || '');
  const customerEmail = sanitizeInput(data.email || '');
  const customerNote = sanitizeInput(data.note || '');
  const pricing = resolveOrderPricing(data.amount, data.product || 'Payment', data.coupon, data.items);
  const { product, items, subtotal, discount, amount, coupon } = pricing;

  if (!Number.isFinite(amount) || amount < 1) {
    return res.json({ success: false, msg: 'Invalid amount' });
  }

  const amountPaise = Math.round(amount * 100);
  const authHeader = 'Basic ' + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');

  try {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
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
      return res.status(response.status >= 400 ? response.status : 400).json({
        success: false,
        msg: errDesc,
      });
    }

    ordersStore[order.id] = {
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
    };
    saveJsonStore('orders.json', ordersStore);

    return res.json({
      success: true,
      order_id: order.id,
      amount,
      key_id: RAZORPAY_KEY_ID,
    });
  } catch (err) {
    return res.status(502).json({ success: false, msg: 'Razorpay order create failed: ' + (err?.message || 'network error') });
  }
});

function finalizePaidOrder(orderId, paymentId, extraMeta = {}) {
  const existingOrder = ordersStore[orderId] || null;
  const nowStr = formatDateTime();
  const base = existingOrder || {
    product: extraMeta.product || 'Razorpay Payment',
    amount: extraMeta.amount || 0,
    method: extraMeta.method || 'razorpay',
    created: nowStr,
  };

  const resolvedPayId = paymentId || base.payment_id || base.utr || orderId;
  const savedOrder = {
    ...base,
    amount: (Number(base.amount) > 0 ? Number(base.amount) : Number(extraMeta.amount || 0)) || 0,
    status: 'paid',
    payment_id: resolvedPayId,
    payment_method: extraMeta.payment_method || base.payment_method || base.method || 'razorpay',
    vpa: extraMeta.vpa || base.vpa || '',
    utr: extraMeta.utr || base.utr || '',
    verified_at: base.verified_at || nowStr,
    ...(extraMeta.verified_by ? { verified_by: extraMeta.verified_by } : {}),
  };

  if (String(savedOrder.product || '').toLowerCase().includes('surajrank')) {
    if (savedOrder.download_token && tokensStore[savedOrder.download_token]) {
      // keep existing valid token
    } else {
      const token = crypto.randomBytes(24).toString('hex');
      tokensStore[token] = {
        order_id: orderId,
        payment_id: resolvedPayId,
        product: savedOrder.product,
        created: nowStr,
        downloads: 0,
      };
      saveJsonStore('downloads-tokens.json', tokensStore);
      savedOrder.download_token = token;
    }
  }

  const licHaystack = [
    String(savedOrder.product || ''),
    ...(Array.isArray(savedOrder.items) ? savedOrder.items.map((i) => String(i?.name || '')) : []),
  ]
    .join(' ')
    .toLowerCase();
  if (/hybrid\s*anime|anime\s*buddy|pro\s*key|software\s*license/.test(licHaystack)) {
    if (!savedOrder.license_key) {
      const isMonthly = licHaystack.includes('monthly');
      const licensePlan = isMonthly ? 'premium_monthly' : 'premium_yearly';
      const days = isMonthly ? 30 : 365;
      const digest = crypto
        .createHmac('sha256', RAZORPAY_KEY_SECRET || SESSION_SECRET || 'sgd-pro-license-v1')
        .update(`evlic|${orderId}|${resolvedPayId}|${licensePlan}`)
        .digest();
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const pickChars = (offset, count) => {
        let out = '';
        for (let i = 0; i < count; i++) out += alphabet[digest[offset + i] % alphabet.length];
        return out;
      };
      const key = `EV-${pickChars(0, 4)}-${pickChars(4, 4)}-${pickChars(8, 4)}-${isMonthly ? 'M' : 'Y'}${pickChars(12, 3)}`;
      const expiresAt = new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
      savedOrder.license_key = key;
      savedOrder.license_plan = licensePlan;
      savedOrder.license_expires_at = expiresAt;
      licensesStore[key] = {
        key,
        plan: licensePlan,
        tier: 'premium',
        order_id: orderId,
        product: savedOrder.product,
        expires_at: expiresAt,
        customer_name: savedOrder.customer?.name || 'Customer',
        customer_email: isValidCustomerEmail(savedOrder.customer?.email) ? String(savedOrder.customer.email).trim().toLowerCase() : '',
        status: 'active',
        created_at: nowStr,
      };
      saveJsonStore('licenses.json', licensesStore);
    }
  }

  const alreadyInLeads = leadsStore.some((l) =>
    String(l.mg || '').includes(orderId) || (resolvedPayId && String(l.mg || '').includes(resolvedPayId))
  );
  if (!alreadyInLeads) {
    let newLeadId = 1;
    for (const l of leadsStore) {
      if (typeof l.id === 'number' && l.id >= newLeadId) newLeadId = l.id + 1;
    }
    const cust = savedOrder.customer || {};
    const vpaPart = savedOrder.vpa ? ` · VPA: ${savedOrder.vpa}` : '';
    const utrPart = savedOrder.utr ? ` · UTR: ${savedOrder.utr}` : '';
    leadsStore.push({
      id: newLeadId,
      name: cust.name || 'Paid Client',
      email: cust.email || '',
      ph: cust.phone || '',
      sv: `Paid Order: ${savedOrder.product || 'Website / Service'}`,
      bg: String(savedOrder.amount || 0),
      st: 'converted',
      dt: savedOrder.verified_at || nowStr,
      mg: `PayID: ${resolvedPayId} · Order: ${orderId}${vpaPart}${utrPart}${cust.note ? ' · ' + cust.note : ''}`,
    });
    saveJsonStore('leads.json', leadsStore);
  }

  const shouldNotify = !savedOrder.owner_notified;
  const shouldEmail = !savedOrder.email_sent && isValidCustomerEmail(savedOrder.customer?.email);
  savedOrder.owner_notified = true;
  ordersStore[orderId] = savedOrder;
  saveJsonStore('orders.json', ordersStore);

  if (shouldNotify) {
    notifyOwnerWhatsApp(orderId, savedOrder);
  }
  if (shouldEmail) {
    sendCustomerOrderEmail(orderId, savedOrder).then((emailRes) => {
      if (emailRes && emailRes.sent && ordersStore[orderId]) {
        ordersStore[orderId].email_sent = true;
        ordersStore[orderId].email_sent_at = formatDateTime();
        saveJsonStore('orders.json', ordersStore);
      }
    }).catch(() => {});
  }
  return savedOrder;
}

async function fetchRazorpayOrderPayment(orderId) {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET || !orderId.startsWith('order_')) {
    return null;
  }
  const authHeader = 'Basic ' + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`, {
      method: 'GET',
      headers: { Authorization: authHeader },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    const paidItem =
      items.find((p) => p && p.status === 'captured') ||
      items.find((p) => p && p.status === 'authorized');
    return paidItem || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// POST /api/verify-payment (and legacy /assets/php/verify-payment.php)
app.post(['/api/verify-payment', '/assets/php/verify-payment.php'], (req, res) => {
  if (!RAZORPAY_KEY_SECRET) {
    return res.status(500).json({ success: false, msg: 'Server not configured: RAZORPAY_KEY_SECRET missing' });
  }

  const data = req.body || {};
  const orderId = String(data.razorpay_order_id || '').trim();
  const paymentId = String(data.razorpay_payment_id || '').trim();
  const signature = String(data.razorpay_signature || '').trim();

  if (!/^[a-zA-Z0-9_]{6,64}$/.test(orderId) || !/^[a-zA-Z0-9_]{6,64}$/.test(paymentId) || !/^[a-fA-F0-9]{32,128}$/.test(signature)) {
    return res.status(400).json({ success: false, msg: 'Missing or invalid verification fields' });
  }

  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const isValid = timingSafeCompareStr(expected, signature);

  if (!isValid) {
    return res.status(403).json({
      success: false,
      msg: 'Signature verification failed — payment could not be confirmed as genuine',
    });
  }

  const savedOrder = finalizePaidOrder(orderId, paymentId, {});

  return res.json({
    success: true,
    msg: 'Payment verified',
    order_id: orderId,
    payment_id: savedOrder.payment_id,
    amount: savedOrder.amount || 0,
    product: savedOrder.product || 'Razorpay Payment',
    download_token: savedOrder.download_token || null,
    license_key: savedOrder.license_key || null,
    license_plan: savedOrder.license_plan || null,
    license_expires_at: savedOrder.license_expires_at || null,
    whatsapp_url: buildOrderWhatsAppUrl(orderId, savedOrder),
    whatsapp_text: buildOrderWhatsAppText(orderId, savedOrder),
  });
});

// GET /api/order-status (Auto-Fetch Live Razorpay & UPI Payment Status)
app.get(['/api/order-status', '/assets/php/order-status.php'], async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const orderId = String(req.query?.order_id || '').trim();
  if (!/^[a-zA-Z0-9_-]{6,64}$/.test(orderId)) {
    return res.status(400).json({ success: false, msg: 'Invalid order_id' });
  }

  let order = ordersStore[orderId] || null;
  let autoFetched = false;

  if (orderId.startsWith('order_') && (!order || order.status !== 'paid')) {
    const paidItem = await fetchRazorpayOrderPayment(orderId);
    if (paidItem && paidItem.id) {
      const acq = paidItem.acquirer_data || {};
      const utr = String(acq.rrn || acq.upi_transaction_id || '').trim();
      const vpa = String(paidItem.vpa || paidItem.upi?.vpa || '').trim();
      const amtInr = paidItem.amount ? Math.round(Number(paidItem.amount) / 100) : 0;
      order = finalizePaidOrder(orderId, paidItem.id, {
        payment_method: paidItem.method || 'razorpay',
        vpa,
        utr,
        amount: amtInr,
      });
      autoFetched = true;
    }
  }

  if (!order) {
    return res.json({ success: false, order_id: orderId, status: 'not_found' });
  }

  return res.json({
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
});

// GET /api/order-lookup (Customer Order Tracking by Order ID, Email, Pro Key, or 10-digit Mobile Number)
app.get(['/api/order-lookup', '/assets/php/order-lookup.php'], async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const q = String(req.query?.q || '').trim();
  if (!q || q.length < 6 || q.length > 120) {
    return res.status(400).json({ success: false, msg: 'Enter a valid Order ID, Email, Pro Key, or 10-digit WhatsApp number.' });
  }

  const cleanDigits = q.replace(/\D/g, '');
  const upperQ = q.toUpperCase();
  const lowerQ = q.toLowerCase();
  const isOrderIdQuery = /^(order_|upi_)[a-zA-Z0-9_-]{4,60}$/.test(q);
  const isLicKeyQuery = /^EV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(upperQ);
  const isEmailQuery = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lowerQ);
  const matches = [];

  if (isOrderIdQuery) {
    let ord = ordersStore[q] || null;
    if (q.startsWith('order_') && (!ord || ord.status !== 'paid')) {
      const paidItem = await fetchRazorpayOrderPayment(q);
      if (paidItem && paidItem.id) {
        const acq = paidItem.acquirer_data || {};
        ord = finalizePaidOrder(q, paidItem.id, {
          payment_method: paidItem.method || 'razorpay',
          vpa: String(paidItem.vpa || paidItem.upi?.vpa || '').trim(),
          utr: String(acq.rrn || acq.upi_transaction_id || '').trim(),
          amount: paidItem.amount ? Math.round(Number(paidItem.amount) / 100) : 0,
        });
      }
    }
    if (ord) {
      matches.push([q, ord]);
    }
  } else if (isLicKeyQuery) {
    const lic = licensesStore[upperQ] || null;
    if (lic) {
      let ord = lic.order_id ? ordersStore[lic.order_id] : null;
      if (!ord) {
        ord = {
          product: lic.product || 'Pro Software License',
          status: lic.status === 'active' ? 'paid' : 'expired',
          amount: lic.plan === 'premium_monthly' ? 149 : 999,
          method: 'razorpay',
          customer: {
            name: lic.customer_name || 'Client',
            phone: '',
            email: lic.customer_email || '',
          },
          created: lic.created_at || '',
          verified_at: lic.created_at || '',
          license_key: lic.key,
          license_plan: lic.plan || 'premium_yearly',
          license_expires_at: lic.expires_at || null,
        };
      }
      matches.push([lic.order_id || lic.key, ord]);
    }
  } else if (isEmailQuery) {
    if (isValidCustomerEmail(lowerQ)) {
      for (const [id, ord] of Object.entries(ordersStore)) {
        if (!ord || typeof ord !== 'object') continue;
        if (String(ord.customer?.email || '').trim().toLowerCase() === lowerQ) {
          matches.push([id, ord]);
        }
      }
    }
  } else if (cleanDigits.length >= 10) {
    const targetLast10 = cleanDigits.slice(-10);
    for (const [id, ord] of Object.entries(ordersStore)) {
      if (!ord || typeof ord !== 'object') continue;
      const ordPhoneDigits = String(ord.customer?.phone || '').replace(/\D/g, '');
      if (ordPhoneDigits.length >= 10 && ordPhoneDigits.slice(-10) === targetLast10) {
        if (id.startsWith('order_') && ord.status !== 'paid') {
          const paidItem = await fetchRazorpayOrderPayment(id);
          if (paidItem && paidItem.id) {
            const acq = paidItem.acquirer_data || {};
            finalizePaidOrder(id, paidItem.id, {
              payment_method: paidItem.method || 'razorpay',
              vpa: String(paidItem.vpa || paidItem.upi?.vpa || '').trim(),
              utr: String(acq.rrn || acq.upi_transaction_id || '').trim(),
              amount: paidItem.amount ? Math.round(Number(paidItem.amount) / 100) : 0,
            });
          }
        }
        matches.push([id, ordersStore[id] || ord]);
      }
    }
  } else {
    return res.status(400).json({ success: false, msg: 'Enter Order ID, Email, Pro Key (EV-...), or 10-digit WhatsApp number.' });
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
      email_masked: maskEmailAddr(o.customer?.email || ''),
      has_email: isValidCustomerEmail(o.customer?.email || ''),
      note: o.customer?.note || '',
    },
    created: o.created || '',
    verified_at: o.verified_at || '',
    download_token: o.download_token || null,
    license_key: o.license_key || null,
    license_plan: o.license_plan || null,
    license_expires_at: o.license_expires_at || null,
    portal_url: buildCustomerPortalUrl(id, o),
    whatsapp_url: buildOrderWhatsAppUrl(id, o),
    whatsapp_text: buildOrderWhatsAppText(id, o),
  }));

  return res.json({ success: true, orders: results });
});

app.post('/api/resend-license-email', async (req, res) => {
  const data = req.body || {};
  const rawKey = String(data.key || '').trim().toUpperCase();
  const rawOrderId = String(data.order_id || '').trim();
  const rawEmail = String(data.email || '').trim().toLowerCase();
  const evRx = /^EV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

  let orderId = '';
  let order = null;
  let verifiedByKey = false;

  if (evRx.test(rawKey)) {
    const lic = licensesStore[rawKey];
    if (lic && lic.status === 'active') {
      verifiedByKey = true;
      orderId = lic.order_id || rawOrderId || rawKey;
      order = (lic.order_id && ordersStore[lic.order_id]) || {
        product: lic.product || 'Pro Software License',
        status: 'paid',
        amount: lic.plan === 'premium_monthly' ? 149 : 999,
        license_key: lic.key,
        license_plan: lic.plan || 'premium_yearly',
        license_expires_at: lic.expires_at || '',
        customer: { name: lic.customer_name || 'Customer', email: lic.customer_email || '' },
        created: lic.created_at || formatDateTime(),
      };
    }
  }

  if (!order && /^(order_|upi_)[a-zA-Z0-9_-]{4,60}$/.test(rawOrderId)) {
    const ord = ordersStore[rawOrderId];
    if (ord && ord.status === 'paid') {
      orderId = rawOrderId;
      order = ord;
      if (rawKey && ord.license_key && String(ord.license_key).toUpperCase() === rawKey) {
        verifiedByKey = true;
      }
    }
  }

  if (!order) {
    return res.status(404).json({ success: false, msg: 'Active paid order or Pro License Key not found. Verify your Order ID or EV-... key first.' });
  }

  const storedEmail = isValidCustomerEmail(order?.customer?.email)
    ? String(order.customer.email).trim().toLowerCase()
    : '';
  const requestedEmail = isValidCustomerEmail(rawEmail) ? rawEmail : '';

  let destinationEmail = '';
  if (requestedEmail) {
    if (verifiedByKey || (storedEmail && storedEmail === requestedEmail) || !order.license_key) {
      destinationEmail = requestedEmail;
    } else {
      return res.status(403).json({ success: false, msg: 'Please include your EV-... Pro License Key to send details to a new email address.' });
    }
  } else if (storedEmail) {
    destinationEmail = storedEmail;
  }

  const portalUrl = buildCustomerPortalUrl(orderId, order);
  if (!destinationEmail) {
    return res.status(400).json({
      success: false,
      needs_email: true,
      portal_url: portalUrl,
      msg: 'Enter your email address to receive your Pro License Key, download links & future update access.',
    });
  }

  if (verifiedByKey && !storedEmail && ordersStore[orderId]) {
    ordersStore[orderId].customer = { ...(ordersStore[orderId].customer || {}), email: destinationEmail };
    saveJsonStore('orders.json', ordersStore);
    order = ordersStore[orderId];
  }

  const sendRes = await sendCustomerOrderEmail(orderId, order, SITE_ORIGIN_URL, destinationEmail);
  if (sendRes.sent) {
    if (ordersStore[orderId]) {
      ordersStore[orderId].email_sent = true;
      ordersStore[orderId].email_sent_at = formatDateTime();
      saveJsonStore('orders.json', ordersStore);
    }
    return res.json({
      success: true,
      email_sent: true,
      email_configured: true,
      masked_email: maskEmailAddr(destinationEmail),
      portal_url: portalUrl,
      msg: `Pro Key & download links sent automatically to ${maskEmailAddr(destinationEmail)}!`,
    });
  }

  if (!sendRes.configured) {
    return res.json({
      success: true,
      email_sent: false,
      email_configured: false,
      masked_email: maskEmailAddr(destinationEmail),
      portal_url: portalUrl,
      msg: 'Email delivery key is not configured on the server yet — bookmark your My Pro Hub link or download your offline Pro Pass (.txt) below.',
    });
  }

  return res.status(502).json({
    success: false,
    email_sent: false,
    email_configured: true,
    portal_url: portalUrl,
    msg: 'Could not deliver email right now. Download your Pro Pass (.txt) or bookmark My Pro Hub below.',
  });
});

// POST /api/upi-intent (Registers UPI deep-link initiation so auto-fetch polling can track it)
app.post(['/api/upi-intent', '/assets/php/upi-intent.php'], (req, res) => {
  const data = req.body || {};
  const name = sanitizeInput(data.name || '') || 'Direct UPI Client';
  const phone = sanitizeInput(data.phone || '');
  const email = sanitizeInput(data.email || '');
  const note = sanitizeInput(data.note || '');
  const pricing = resolveOrderPricing(data.amount, data.product || 'Service Payment', data.coupon, data.items);
  const { product, items, subtotal, discount, amount, coupon } = pricing;

  if (!Number.isFinite(amount) || amount < 100) {
    return res.status(400).json({ success: false, msg: 'Invalid amount' });
  }

  const requestedId = String(data.order_id || '').trim();
  let orderId = '';
  if (/^upi_[a-zA-Z0-9_-]{6,48}$/.test(requestedId) && ordersStore[requestedId] && ordersStore[requestedId].status !== 'paid') {
    orderId = requestedId;
  } else {
    orderId = 'upi_' + crypto.randomBytes(6).toString('hex');
  }

  const created = ordersStore[orderId]?.created || formatDateTime();
  ordersStore[orderId] = {
    ...(ordersStore[orderId] || {}),
    product,
    items,
    subtotal,
    discount,
    coupon,
    amount,
    method: 'upi',
    status: ordersStore[orderId]?.status || 'awaiting_payment',
    customer: { name, phone, email, note },
    created,
  };
  saveJsonStore('orders.json', ordersStore);

  return res.json({
    success: true,
    order_id: orderId,
    status: ordersStore[orderId].status,
    amount,
    subtotal,
    discount,
    coupon,
    product,
  });
});

// POST /api/razorpay-webhook (Server-to-server Razorpay callback for instant payment auto-confirmation)
app.post('/api/razorpay-webhook', async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  const event = req.body || {};
  const payEntity = event?.payload?.payment?.entity || null;
  const ordEntity = event?.payload?.order?.entity || null;
  const orderId = String(payEntity?.order_id || ordEntity?.id || '').trim();
  const paymentId = String(payEntity?.id || '').trim();

  if (!/^[a-zA-Z0-9_]{6,64}$/.test(orderId)) {
    return res.status(400).json({ success: false });
  }

  if (webhookSecret) {
    const sigHeader = String(req.headers['x-razorpay-signature'] || '').trim();
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(event))
      .digest('hex');
    if (!sigHeader || !timingSafeCompareStr(expected, sigHeader)) {
      return res.status(403).json({ success: false });
    }
  } else {
    // Without webhook secret, always verify live against Razorpay API before trusting status
    const livePayment = await fetchRazorpayOrderPayment(orderId);
    if (!livePayment || !livePayment.id) {
      return res.json({ received: true, verified: false });
    }
    const acq = livePayment.acquirer_data || {};
    finalizePaidOrder(orderId, livePayment.id, {
      payment_method: livePayment.method || 'razorpay',
      vpa: livePayment.vpa || livePayment.upi?.vpa || '',
      utr: acq.rrn || acq.upi_transaction_id || '',
      amount: livePayment.amount ? Math.round(Number(livePayment.amount) / 100) : 0,
    });
    return res.json({ received: true, verified: true });
  }

  if (payEntity && (payEntity.status === 'captured' || payEntity.status === 'authorized')) {
    const acq = payEntity.acquirer_data || {};
    finalizePaidOrder(orderId, paymentId, {
      payment_method: payEntity.method || 'razorpay',
      vpa: payEntity.vpa || payEntity.upi?.vpa || '',
      utr: acq.rrn || acq.upi_transaction_id || '',
      amount: payEntity.amount ? Math.round(Number(payEntity.amount) / 100) : 0,
    });
  }
  return res.json({ received: true });
});

// POST /api/upi-submit (Direct UPI UTR Submission & Recording with Duplicate UTR Guard)
app.post(['/api/upi-submit', '/assets/php/upi-submit.php'], (req, res) => {
  const data = req.body || {};
  const name = sanitizeInput(data.name);
  const phone = sanitizeInput(data.phone);
  const email = sanitizeInput(data.email);
  const note = sanitizeInput(data.note);
  const utrRaw = String(data.utr || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const pricing = resolveOrderPricing(data.amount, data.product || 'Service Payment', data.coupon, data.items);
  const { product, items, subtotal, discount, amount, coupon } = pricing;

  if (!name || name.length < 2) {
    return res.status(400).json({ success: false, msg: 'Please enter your full name.' });
  }
  if (!phone || phone.replace(/\D/g, '').length < 10) {
    return res.status(400).json({ success: false, msg: 'Please enter a valid 10-digit WhatsApp number.' });
  }
  if (!Number.isFinite(amount) || amount < 100) {
    return res.status(400).json({ success: false, msg: 'Minimum payment amount is ₹100.' });
  }
  if (!utrRaw || utrRaw.length < 6 || utrRaw.length > 32) {
    return res.status(400).json({ success: false, msg: 'Enter a valid UPI Transaction ID / 12-digit UTR number.' });
  }

  // Duplicate UTR protection: reject reuse across different clients/orders, allow safe idempotent retry for identical phone+amount
  const incomingLast10 = phone.replace(/\D/g, '').slice(-10);
  for (const [existingId, existingOrder] of Object.entries(ordersStore)) {
    if (existingOrder && existingOrder.utr && existingOrder.utr === utrRaw) {
      const existingLast10 = String(existingOrder.customer?.phone || '').replace(/\D/g, '').slice(-10);
      const sameClientAndAmount = Boolean(incomingLast10 && existingLast10 === incomingLast10 && Number(existingOrder.amount) === Number(amount));
      if (!sameClientAndAmount) {
        return res.status(409).json({
          success: false,
          duplicate: true,
          msg: 'Ye UTR number pehle hi ek order mein use ho chuka hai! Har payment ke liye naya 12-digit UTR enter karein.',
        });
      }
      return res.json({
        success: true,
        duplicate: true,
        order_id: existingId,
        utr: utrRaw,
        amount: existingOrder.amount,
        subtotal: existingOrder.subtotal || existingOrder.amount,
        discount: existingOrder.discount || 0,
        coupon: existingOrder.coupon || '',
        product: existingOrder.product,
        status: existingOrder.status || 'pending_verification',
        created: existingOrder.created,
        download_token: existingOrder.download_token || null,
        whatsapp_url: buildOrderWhatsAppUrl(existingId, existingOrder),
        whatsapp_text: buildOrderWhatsAppText(existingId, existingOrder),
      });
    }
  }

  const orderId = 'upi_' + crypto.randomBytes(6).toString('hex');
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
    customer: {
      name,
      phone,
      email,
      note,
    },
    created,
  };
  ordersStore[orderId] = newUpiOrder;
  saveJsonStore('orders.json', ordersStore);

  // Also record into leadsStore so admin lead manager reflects the payment inquiry
  let newId = 1;
  for (const l of leadsStore) {
    if (typeof l.id === 'number' && l.id >= newId) newId = l.id + 1;
  }
  leadsStore.push({
    id: newId,
    name,
    email,
    ph: phone,
    sv: `UPI Payment: ${product}`,
    bg: String(amount),
    st: 'warm',
    dt: created,
    mg: `UTR: ${utrRaw}${coupon ? ' · Coupon: ' + coupon : ''}${note ? ' · ' + note : ''}`,
  });
  saveJsonStore('leads.json', leadsStore);
  notifyOwnerWhatsApp(orderId, newUpiOrder);

  return res.json({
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
});

// GET /api/admin/orders (Admin authenticated)
app.get('/api/admin/orders', requireAdminAuth, (req, res) => {
  const list = Object.entries(ordersStore)
    .map(([id, o]) => ({ id, ...(o || {}) }))
    .sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
  return res.json({
    success: true,
    razorpayConfigured: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
    upiId: MERCHANT_UPI_ID,
    orders: list,
  });
});

// POST /api/admin/orders (Admin authenticated)
app.post('/api/admin/orders', requireAdminAuth, (req, res) => {
  const data = req.body || {};
  const action = String(data.action || '');
  const orderId = String(data.id || '').trim();

  if (!orderId || !ordersStore[orderId]) {
    return res.status(404).json({ success: false, msg: 'Order not found' });
  }

  if (action === 'mark_paid') {
    const updated = finalizePaidOrder(orderId, ordersStore[orderId]?.payment_id || ordersStore[orderId]?.utr || orderId, {
      verified_by: req.adminUser || 'admin',
    });
    return res.json({ success: true, order: { id: orderId, ...updated } });
  }

  if (action === 'mark_failed') {
    ordersStore[orderId] = {
      ...ordersStore[orderId],
      status: 'failed',
      updated_at: formatDateTime(),
    };
    saveJsonStore('orders.json', ordersStore);
    return res.json({ success: true });
  }

  if (action === 'delete') {
    delete ordersStore[orderId];
    saveJsonStore('orders.json', ordersStore);
    return res.json({ success: true });
  }

  return res.status(400).json({ success: false, msg: 'Unknown action' });
});

// GET/POST /api/verify-license (and /v1/license/verify compatibility for Desktop & Android apps)
app.options(['/api/verify-license', '/v1/license/verify'], (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  return res.sendStatus(204);
});
app.all(['/api/verify-license', '/v1/license/verify'], (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  const rawKey = req.method === 'GET' ? req.query?.key : req.body?.key;
  const key = String(rawKey || '').trim().toUpperCase();
  if (!/^EV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) {
    return res.status(400).json({ valid: false, reason: 'invalid_format', msg: 'Enter valid key in EV-XXXX-XXXX-XXXX-XXXX format.' });
  }
  const rec = licensesStore[key] || null;
  if (rec && rec.status === 'active') {
    const expMs = rec.expires_at ? Date.parse(rec.expires_at) : 0;
    if (expMs && expMs < Date.now()) {
      return res.json({ valid: false, key, reason: 'expired', plan: rec.plan, expires_at: rec.expires_at, msg: 'This Pro License Key has expired.' });
    }
    return res.json({
      valid: true,
      key: rec.key,
      tier: 'premium',
      plan: rec.plan || 'premium_yearly',
      product: rec.product || 'Pro Software License',
      order_id: rec.order_id || '',
      expires: expMs || 0,
      expires_at: rec.expires_at || null,
      quota: { chat: 120, agent: 60, news: 30, tts: 60 },
    });
  }
  return res.json({
    valid: false,
    key,
    reason: 'unknown_key',
    msg: 'License key not found in active orders. Buy or check your Order ID on Track Order.',
  });
});

// GET /api/download-theme (and legacy /assets/php/download-theme.php)
app.get(['/api/download-theme', '/assets/php/download-theme.php'], (req, res) => {
  const token = String(req.query?.token || '').trim();

  if (!token || !/^[a-f0-9]{48}$/.test(token)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(403).send(
      'Invalid ya missing download link. Agar aapne payment kiya hai, WhatsApp par contact karo: https://wa.me/917289056643'
    );
  }

  const entry = tokensStore[token];
  if (!entry) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(403).send(
      'Ye download link invalid hai ya expire ho chuka hai. WhatsApp par contact karo: https://wa.me/917289056643'
    );
  }

  const createdTs = Date.parse(entry.created.replace(' ', 'T') + 'Z');
  const expired = Number.isFinite(createdTs) && (Date.now() - createdTs) > 30 * 24 * 3600 * 1000;
  const tooMany = (entry.downloads || 0) >= 10;

  if (expired || tooMany) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(403).send(
      'Is link ki download limit ya validity khatam ho gayi hai. WhatsApp par contact karo aur naya link paao: https://wa.me/917289056643'
    );
  }

  if (!fs.existsSync(DOWNLOAD_ZIP_PATH)) {
    return res.status(404).send('File not found. WhatsApp par contact karo: https://wa.me/917289056643');
  }

  tokensStore[token].downloads = (entry.downloads || 0) + 1;
  tokensStore[token].last_download = formatDateTime();
  saveJsonStore('downloads-tokens.json', tokensStore);

  res.setHeader('Content-Description', 'File Transfer');
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="SurajRank-Pro.zip"');
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  return res.sendFile(DOWNLOAD_ZIP_PATH);
});

const SOFTWARE_CATALOG = {
  'hybrid-anime-pc-exe': {
    owner: 'wegoswami',
    repo: 'anime-ai-pc',
    tag: 'v3.25.0',
    filename: 'HybridAnimeAI-Setup-3.25.0.exe',
    ext: '.exe',
    mime: 'application/vnd.microsoft.portable-executable',
  },
  'hybrid-anime-pc-zip': {
    owner: 'wegoswami',
    repo: 'anime-ai-pc',
    tag: 'v3.25.0',
    filename: 'HybridAnimeAI-3.25.0.zip',
    ext: '.zip',
    mime: 'application/zip',
  },
  'anime-buddy-apk': {
    owner: 'wegoswami',
    repo: 'anime-ai-android',
    tag: 'v4.22.0',
    filename: 'AnimeBuddy-4.22.0.apk',
    ext: '.apk',
    mime: 'application/vnd.android.package-archive',
  },
};

app.get('/api/download-software', async (req, res) => {
  const appKey = String(req.query?.app || '').trim().toLowerCase();
  const spec = SOFTWARE_CATALOG[appKey];
  if (!spec) {
    return res.status(400).type('text/plain').send('Invalid software package requested.');
  }
  const token = String(process.env.GITHUB_TOKEN || '').trim().replace(/^["']|["']$/g, '');
  if (!token) {
    return res
      .status(503)
      .type('text/plain')
      .send('Server download token (GITHUB_TOKEN) is not configured yet. Contact WhatsApp: https://wa.me/917289056643');
  }
  const ghHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SurajGoswamiDigital/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  try {
    let asset = null;
    let lastStatus = 0;
    let lastMessage = '';
    const pickAsset = (arr) =>
      Array.isArray(arr)
        ? arr.find((a) => a && a.name === spec.filename) ||
          arr.find((a) => a && typeof a.name === 'string' && a.name.toLowerCase().endsWith(spec.ext)) ||
          null
        : null;
    for (const apiUrl of [
      `https://api.github.com/repos/${spec.owner}/${spec.repo}/releases/latest`,
      `https://api.github.com/repos/${spec.owner}/${spec.repo}/releases?per_page=10`,
      `https://api.github.com/repos/${spec.owner}/${spec.repo}/releases/tags/${spec.tag}`,
    ]) {
      const relRes = await fetch(apiUrl, { headers: ghHeaders });
      if (!relRes.ok) {
        lastStatus = relRes.status;
        const errBody = await relRes.json().catch(() => null);
        if (errBody && errBody.message) lastMessage = String(errBody.message);
        continue;
      }
      const rel = await relRes.json().catch(() => null);
      if (Array.isArray(rel)) {
        for (const r of rel) {
          asset = pickAsset(r?.assets);
          if (asset) break;
        }
      } else {
        asset = pickAsset(rel?.assets);
      }
      if (asset) break;
    }
    if (!asset || !asset.url) {
      if (lastStatus === 401) {
        return res.status(502).type('text/plain').send('GitHub download token is invalid or expired (401).');
      }
      if (lastStatus === 403 || lastStatus === 404) {
        return res.status(502).type('text/plain').send(`GitHub repository access failed (${lastStatus}${lastMessage ? ': ' + lastMessage : ''}). Verify GITHUB_TOKEN has Contents: Read-only on ${spec.owner}/${spec.repo}.`);
      }
      return res.status(404).type('text/plain').send('Software build not found in release assets.');
    }
    const assetApiRes = await fetch(asset.url, {
      method: 'GET',
      headers: { ...ghHeaders, Accept: 'application/octet-stream' },
      redirect: 'manual',
    });
    let upstreamRes = assetApiRes;
    const location = assetApiRes.headers.get('location');
    if (assetApiRes.status >= 300 && assetApiRes.status < 400 && location) {
      upstreamRes = await fetch(location, {
        method: req.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: { 'User-Agent': 'SurajGoswamiDigital/1.0' },
      });
    }
    if (!upstreamRes.ok || !upstreamRes.body) {
      return res.status(502).type('text/plain').send(`Download temporarily unavailable (HTTP ${upstreamRes.status}).`);
    }
    const downloadName = asset.name || spec.filename;
    res.setHeader('Content-Type', spec.mime || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    const len = upstreamRes.headers.get('content-length') || (asset.size ? String(asset.size) : '');
    if (len) res.setHeader('Content-Length', len);
    if (req.method === 'HEAD') return res.status(200).end();
    Readable.fromWeb(upstreamRes.body).pipe(res);
  } catch {
    if (!res.headersSent) {
      res.status(502).type('text/plain').send('Could not fetch release build.');
    }
  }
});

app.get('/api/software-releases', async (_req, res) => {
  const token = String(process.env.GITHUB_TOKEN || '').trim().replace(/^["']|["']$/g, '');
  const specs = {
    pc: {
      owner: 'wegoswami',
      repo: 'anime-ai-pc',
      name: 'Hybrid Anime AI — Windows PC',
      fallbackTag: 'v3.25.0',
      assets: {
        exe: { appKey: 'hybrid-anime-pc-exe', fallbackSizeMb: 152 },
        zip: { appKey: 'hybrid-anime-pc-zip', fallbackSizeMb: 224 },
      },
    },
    android: {
      owner: 'wegoswami',
      repo: 'anime-ai-android',
      name: 'Anime Buddy — Android App',
      fallbackTag: 'v4.22.0',
      assets: {
        apk: { appKey: 'anime-buddy-apk', fallbackSizeMb: 1.5 },
      },
    },
  };
  const fmtMb = (bytes, fallback) => {
    if (typeof bytes === 'number' && bytes > 0) {
      const mb = bytes / (1024 * 1024);
      return mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
    }
    return `${fallback} MB`;
  };
  const cleanNotes = (body) =>
    String(body || '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[#*_`>]/g, '')
      .replace(/\r/g, '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4)
      .join(' · ')
      .slice(0, 260);
  const fetchOne = async (cfg) => {
    const fallback = {
      name: cfg.name,
      version: cfg.fallbackTag,
      published_at: '',
      notes: '',
      source: 'default',
      downloads: Object.fromEntries(
        Object.entries(cfg.assets).map(([ext, meta]) => [
          ext,
          { url: `/api/download-software?app=${meta.appKey}`, size_label: `${meta.fallbackSizeMb} MB`, filename: '' },
        ])
      ),
    };
    if (!token) return fallback;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'SurajGoswamiDigital/1.0',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    for (const apiUrl of [
      `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/releases/latest`,
      `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/releases?per_page=1`,
    ]) {
      try {
        const r = await fetch(apiUrl, { headers });
        if (!r.ok) continue;
        const data = await r.json().catch(() => null);
        const rel = Array.isArray(data) ? data[0] : data;
        if (!rel || !rel.tag_name) continue;
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const downloads = {};
        for (const [ext, meta] of Object.entries(cfg.assets)) {
          const found = assets.find((a) => a && typeof a.name === 'string' && a.name.toLowerCase().endsWith('.' + ext));
          downloads[ext] = {
            url: `/api/download-software?app=${meta.appKey}`,
            size_label: fmtMb(found?.size, meta.fallbackSizeMb),
            filename: found?.name || '',
          };
        }
        return {
          name: cfg.name,
          version: String(rel.tag_name).trim(),
          published_at: String(rel.published_at || ''),
          notes: cleanNotes(rel.body),
          source: 'github_live',
          downloads,
        };
      } catch {
        // fallback
      }
    }
    return fallback;
  };
  const [pc, android] = await Promise.all([fetchOne(specs.pc), fetchOne(specs.android)]);
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.json({ success: true, synced_at: new Date().toISOString(), apps: { pc, android } });
});

// POST /api/publish-post (and legacy /assets/php/publish.php, Admin authenticated)
app.post(['/api/publish-post', '/assets/php/publish.php'], requireAdminAuth, (req, res) => {
  const data = req.body || {};
  const html = String(data.html || '');
  const title = String(data.title || '');
  const meta = String(data.meta || '');
  const cat = String(data.cat || 'Blog');
  const emoji = String(data.emoji || '📝');
  const words = parseInt(data.words, 10) || 0;

  if (!html || !title) {
    return res.json({ success: false, msg: 'Missing data — title ya content khaali hai' });
  }

  const slug = makeSlug(data.slug || title);
  if (!slug) {
    return res.json({ success: false, msg: 'Slug generate nahi hua — title check karo' });
  }

  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const today = `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  const todayIso = now.toISOString().slice(0, 10);
  const readMin = Math.max(1, Math.round(words / 200));
  const postUrl = `https://surajgoswami.pro/blogs/${slug}.html`;

  const results = [];
  const blogsDir = path.join(PUBLIC_DIR, 'blogs');
  const targetFile = resolveInsideDir(blogsDir, `${slug}.html`);
  if (!targetFile) {
    return res.status(400).json({ success: false, msg: 'Invalid slug path' });
  }

  try {
    if (!fs.existsSync(blogsDir)) fs.mkdirSync(blogsDir, { recursive: true });
    fs.writeFileSync(targetFile, html, 'utf-8');
    results.push(`✅ Post file saved: blogs/${slug}.html`);
  } catch (err) {
    return res.json({ success: false, msg: '❌ Post file write failed' });
  }

  const blogFile = path.join(PUBLIC_DIR, 'blog.html');
  if (fs.existsSync(blogFile)) {
    const blogHtml = fs.readFileSync(blogFile, 'utf-8');
    const catMap = {
      SEO: 'seo',
      'Web Design': 'web',
      'AI Tools': 'ai',
      WordPress: 'wordpress',
      'Online Earning': 'earning',
      'Digital Marketing': 'marketing',
      Blogging: 'blogging',
    };
    const catSlug = catMap[cat] || cat.toLowerCase().replace(/\s+/g, '-');
    const shortMeta = meta.slice(0, 120);
    const escapeHtml = (s) =>
      String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const newCard = `\n          <div class="blog-card" data-category="${catSlug}" data-aos>\n            <div class="blog-thumb"><div class="blog-thumb-overlay"></div>${escapeHtml(emoji)}</div>\n            <div class="blog-body">\n              <div class="blog-category">${escapeHtml(cat)}</div>\n              <h3><a href="blogs/${slug}.html">${escapeHtml(title)}</a></h3>\n              <p>${escapeHtml(shortMeta)}</p>\n              <div class="blog-meta"><span>📅 ${today}</span><span>⏱️ ${readMin} min</span></div>\n            </div>\n          </div>`;

    const updated = blogHtml.replace(/(<div class="blog-grid"[^>]*>)/, `$1${newCard}`);
    if (updated !== blogHtml) {
      fs.writeFileSync(blogFile, updated, 'utf-8');
      results.push('✅ blog.html updated — card added');
    } else {
      results.push('⚠️ blog.html mein blog-grid nahi mila');
    }
  } else {
    results.push('⚠️ blog.html not found');
  }

  const sitemapFile = path.join(PUBLIC_DIR, 'sitemap.xml');
  if (fs.existsSync(sitemapFile)) {
    let sitemap = fs.readFileSync(sitemapFile, 'utf-8');
    if (!sitemap.includes(`${slug}.html`)) {
      const newUrl = `\n  <url><loc>${postUrl}</loc><lastmod>${todayIso}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`;
      sitemap = sitemap.replace('</urlset>', `${newUrl}\n</urlset>`);
      fs.writeFileSync(sitemapFile, sitemap, 'utf-8');
      results.push('✅ sitemap.xml updated');
    } else {
      results.push('✅ sitemap.xml — URL already present');
    }
  } else {
    results.push('⚠️ sitemap.xml not found');
  }

  return res.json({
    success: true,
    msg: 'Published!',
    url: postUrl,
    slug,
    results,
  });
});

// GET /api/get-post (and legacy /assets/php/get-post.php, Admin authenticated)
app.get(['/api/get-post', '/assets/php/get-post.php'], requireAdminAuth, (req, res) => {
  const slug = String(req.query?.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const blogsDir = path.join(PUBLIC_DIR, 'blogs');
  const filepath = slug ? resolveInsideDir(blogsDir, `${slug}.html`) : null;

  if (!filepath || !fs.existsSync(filepath)) {
    return res.json({ success: false, msg: `Post file nahi mili: blogs/${slug}.html` });
  }

  const html = fs.readFileSync(filepath, 'utf-8');
  const bodyMatch = html.match(/<div class="article-body">([\s\S]*?)<\/div>\s*\n\s*<div class="author-box/);
  const titleMatch = html.match(/<h1 class="article-title">([\s\S]*?)<\/h1>/);
  const metaMatch = html.match(/<meta name="description" content="([^"]+)"/);
  const catMatch = html.match(/<div class="article-category">([\s\S]*?)<\/div>/);

  const stripTags = (s) => (s ? s.replace(/<[^>]+>/g, '').trim() : '');

  return res.json({
    success: true,
    title: titleMatch ? stripTags(titleMatch[1]) : '',
    body: bodyMatch ? bodyMatch[1].trim() : '',
    meta: metaMatch ? metaMatch[1] : '',
    cat: catMatch ? stripTags(catMatch[1]) : '',
    slug,
  });
});

// ─── Protect sensitive files, dotfiles, raw PHP source & internal setup docs ──
app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (
    reqPath.startsWith('/data/') ||
    reqPath === '/data' ||
    reqPath.includes('/.env') ||
    reqPath.includes('/.git') ||
    reqPath === '/server.js' ||
    reqPath === '/package.json' ||
    reqPath === '/bun.lock' ||
    reqPath.endsWith('.log') ||
    reqPath.endsWith('.bak') ||
    reqPath.endsWith('.sql') ||
    reqPath.endsWith('.php') ||
    reqPath.startsWith('/assets/php/') ||
    (reqPath.startsWith('/assets/downloads/') && reqPath.endsWith('.zip')) ||
    reqPath.endsWith('.htaccess') ||
    reqPath === '/readme.txt' ||
    reqPath === '/domain-setup-guide.txt'
  ) {
    return res.status(403).send('Forbidden');
  }
  next();
});

// ─── Short URL Redirects (.htaccess STEP 3.5 parity) ─────────────────────────
const REDIRECTS = {
  '/web-development': '/blogs/web-development-services-complete-guide-for-modern-businesses.html',
  '/web-hosting': '/web-hosting-india.html',
  '/wordpress-developer': '/blogs/wordpress-developer-guide-build-professional-websites.html',
  '/website-developer': '/blogs/website-developer-in-india-expert-web-services.html',
  '/how-to-rank-your-website-on-google': '/blogs/how-to-rank-your-website-on-google-a-complete-beginners-seo-guide.html',
  '/how-to-rank-my-website-in-google': '/blogs/how-to-rank-my-website-in-google-12-proven-seo-tips-that-work.html',
};

app.use((req, res, next) => {
  const cleanPath = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path;
  if (REDIRECTS[cleanPath]) {
    return res.redirect(301, REDIRECTS[cleanPath]);
  }
  next();
});

// ─── Static Site + Clean Extensionless URLs ──────────────────────────────────
app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

// ─── 404 Fallback ────────────────────────────────────────────────────────────
app.use((req, res) => {
  const notFoundPage = path.join(PUBLIC_DIR, '404.html');
  if (fs.existsSync(notFoundPage)) {
    return res.status(404).sendFile(notFoundPage);
  }
  return res.status(404).send('404 Not Found');
});

app.listen(PORT, HOST, () => {
  console.log(`Suraj Goswami Digital running at http://${HOST}:${PORT}`);
});
