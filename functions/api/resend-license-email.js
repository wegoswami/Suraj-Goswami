import {
  buildCustomerPortalUrl,
  formatDateTime,
  isValidCustomerEmail,
  jsonResponse,
  kvGetLicense,
  kvGetOrder,
  kvPutOrder,
  maskEmail,
  readBody,
  sendCustomerOrderEmail,
} from './_lib.js';

const EV_KEY_RX = /^EV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export async function onRequestPost({ request, env }) {
  const data = await readBody(request);
  const rawKey = String(data.key || '').trim().toUpperCase();
  const rawOrderId = String(data.order_id || '').trim();
  const rawEmail = String(data.email || '').trim().toLowerCase();

  let orderId = '';
  let order = null;
  let verifiedByKey = false;

  if (EV_KEY_RX.test(rawKey)) {
    const lic = await kvGetLicense(env, rawKey);
    if (lic && lic.status === 'active') {
      verifiedByKey = true;
      orderId = lic.order_id || rawOrderId || rawKey;
      if (lic.order_id) {
        order = await kvGetOrder(env, lic.order_id);
      }
      if (!order) {
        order = {
          product: lic.product || 'Pro Software License',
          status: 'paid',
          amount: lic.plan === 'premium_monthly' ? 149 : 999,
          license_key: lic.key,
          license_plan: lic.plan || 'premium_yearly',
          license_expires_at: lic.expires_at || '',
          customer: {
            name: lic.customer_name || 'Customer',
            email: lic.customer_email || '',
          },
          created: lic.created_at || formatDateTime(),
        };
      }
    }
  }

  if (!order && /^(order_|upi_)[a-zA-Z0-9_-]{4,60}$/.test(rawOrderId)) {
    const ord = await kvGetOrder(env, rawOrderId);
    if (ord && ord.status === 'paid') {
      orderId = rawOrderId;
      order = ord;
      if (rawKey && ord.license_key && String(ord.license_key).toUpperCase() === rawKey) {
        verifiedByKey = true;
      }
    }
  }

  if (!order) {
    return jsonResponse(
      {
        success: false,
        msg: 'Active paid order or Pro License Key not found. Verify your Order ID or EV-... key first.',
      },
      404
    );
  }

  const storedEmail = isValidCustomerEmail(order?.customer?.email)
    ? String(order.customer.email).trim().toLowerCase()
    : '';
  const requestedEmail = isValidCustomerEmail(rawEmail) ? rawEmail : '';

  // Security guard: require proof of the EV-... key (or matching stored email) before sending to a new email
  let destinationEmail = '';
  if (requestedEmail) {
    if (verifiedByKey || (storedEmail && storedEmail === requestedEmail) || !order.license_key) {
      destinationEmail = requestedEmail;
    } else {
      return jsonResponse(
        {
          success: false,
          msg: 'Please include your EV-... Pro License Key to send details to a new email address.',
        },
        403
      );
    }
  } else if (storedEmail) {
    destinationEmail = storedEmail;
  }

  const portalUrl = buildCustomerPortalUrl(orderId, order);

  if (!destinationEmail) {
    return jsonResponse(
      {
        success: false,
        needs_email: true,
        portal_url: portalUrl,
        msg: 'Enter your email address to receive your Pro License Key, download links & future update access.',
      },
      400
    );
  }

  // Persist newly attached customer email onto KV order & email index if proved by license key
  if (verifiedByKey && !storedEmail && /^(order_|upi_)/.test(orderId)) {
    const updatedOrder = {
      ...order,
      customer: {
        ...(order.customer || {}),
        email: destinationEmail,
      },
    };
    await kvPutOrder(env, orderId, updatedOrder);
    order = updatedOrder;
  }

  const sendRes = await sendCustomerOrderEmail(env, orderId, order, undefined, destinationEmail);
  if (sendRes.sent) {
    if (/^(order_|upi_)/.test(orderId)) {
      await kvPutOrder(env, orderId, { ...order, email_sent: true, email_sent_at: formatDateTime() });
    }
    return jsonResponse({
      success: true,
      email_sent: true,
      email_configured: true,
      masked_email: maskEmail(destinationEmail),
      portal_url: portalUrl,
      msg: `Pro Key & download links sent automatically to ${maskEmail(destinationEmail)}!`,
    });
  }

  if (!sendRes.configured) {
    return jsonResponse({
      success: true,
      email_sent: false,
      email_configured: false,
      masked_email: maskEmail(destinationEmail),
      portal_url: portalUrl,
      msg: 'Email delivery key is not configured on the server yet — bookmark your My Pro Hub link or download your offline Pro Pass (.txt) below.',
    });
  }

  return jsonResponse(
    {
      success: false,
      email_sent: false,
      email_configured: true,
      portal_url: portalUrl,
      msg: 'Could not deliver email right now (' + (sendRes.error || 'provider error') + '). Download your Pro Pass (.txt) or bookmark My Pro Hub below.',
    },
    502
  );
}
