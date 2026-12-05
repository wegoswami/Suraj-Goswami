import { OWNER_WHATSAPP_NUMBER, formatDateTime, jsonResponse, readBody, sanitizeInput } from './_lib.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost({ request, env, waitUntil }) {
  const data = await readBody(request);
  const name = sanitizeInput(data.name || '');
  const email = sanitizeInput(data.email || '');
  const phone = sanitizeInput(data.phone || '');
  const service = sanitizeInput(data.service || 'General Enquiry');
  const budget = sanitizeInput(data.budget || '');
  const message = sanitizeInput(data.message || '');

  if (!name || !message) {
    return jsonResponse({ success: false, message: 'Name and message are required.' }, 400, CORS_HEADERS);
  }

  const lead = {
    id: crypto.randomUUID().slice(0, 8),
    name,
    email,
    ph: phone,
    sv: service,
    bg: budget,
    st: 'hot',
    dt: formatDateTime(),
    mg: message,
  };

  if (env?.SGD_ORDERS) {
    try {
      const existingRaw = await env.SGD_ORDERS.get('leads:list');
      const list = existingRaw ? JSON.parse(existingRaw) : [];
      list.unshift(lead);
      await env.SGD_ORDERS.put('leads:list', JSON.stringify(list.slice(0, 200)));
    } catch {
      // non-fatal
    }
  }

  const text = `NEW ENQUIRY — Suraj Goswami Digital\nName: ${name}\nPhone: ${phone || '—'}\nEmail: ${email || '—'}\nService: ${service}\nBudget: ${budget || '—'}\nMessage: ${message}`;
  const notifyTasks = [];
  if (env?.CALLMEBOT_APIKEY) {
    notifyTasks.push(
      fetch(
        `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(OWNER_WHATSAPP_NUMBER)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(env.CALLMEBOT_APIKEY)}`
      ).catch(() => {})
    );
  }
  if (env?.ORDER_WEBHOOK_URL) {
    notifyTasks.push(
      fetch(env.ORDER_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'contact_enquiry', lead, text }),
      }).catch(() => {})
    );
  }
  if (notifyTasks.length) {
    if (typeof waitUntil === 'function') waitUntil(Promise.allSettled(notifyTasks));
    else await Promise.allSettled(notifyTasks);
  }

  return jsonResponse({ success: true, message: 'Message sent successfully!' }, 200, CORS_HEADERS);
}
