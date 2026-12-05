import { jsonResponse, kvGetLicense, readBody } from './_lib.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const EV_KEY_RX = /^EV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const DEFAULT_QUOTA = { chat: 120, agent: 60, news: 30, tts: 60 };

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

async function handleVerify(rawKey, env) {
  const key = String(rawKey || '').trim().toUpperCase();
  if (!EV_KEY_RX.test(key)) {
    return jsonResponse(
      { valid: false, reason: 'invalid_format', msg: 'Enter valid key in EV-XXXX-XXXX-XXXX-XXXX format.' },
      400,
      CORS_HEADERS
    );
  }

  const envKeys = String(env?.PRO_LICENSE_KEYS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const entry of envKeys) {
    const [k, planHint] = entry.split(':').map((x) => x.trim());
    if (k && k.toUpperCase() === key) {
      const plan = planHint === 'monthly' || /-M[A-Z0-9]{3}$/.test(key) ? 'premium_monthly' : 'premium_yearly';
      return jsonResponse(
        {
          valid: true,
          key,
          tier: 'premium',
          plan,
          product: 'EarthVasi Pro License',
          expires: 0,
          expires_at: null,
          quota: DEFAULT_QUOTA,
        },
        200,
        CORS_HEADERS
      );
    }
  }

  const rec = await kvGetLicense(env, key);
  if (rec && rec.status === 'active') {
    const expMs = rec.expires_at ? Date.parse(rec.expires_at) : 0;
    if (expMs && expMs < Date.now()) {
      return jsonResponse(
        {
          valid: false,
          key,
          reason: 'expired',
          plan: rec.plan,
          expires_at: rec.expires_at,
          msg: 'This Pro License Key has expired. Renew on surajgoswami.pro/software.html',
        },
        200,
        CORS_HEADERS
      );
    }
    return jsonResponse(
      {
        valid: true,
        key: rec.key,
        tier: 'premium',
        plan: rec.plan || 'premium_yearly',
        product: rec.product || 'Pro Software License',
        order_id: rec.order_id || '',
        expires: expMs || 0,
        expires_at: rec.expires_at || null,
        quota: DEFAULT_QUOTA,
      },
      200,
      CORS_HEADERS
    );
  }

  return jsonResponse(
    {
      valid: false,
      key,
      reason: 'unknown_key',
      msg: 'License key not found in active orders. Buy or check your Order ID on Track Order.',
    },
    200,
    CORS_HEADERS
  );
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  return handleVerify(url.searchParams.get('key'), env);
}

export async function onRequestPost({ request, env }) {
  const data = await readBody(request);
  return handleVerify(data.key, env);
}
