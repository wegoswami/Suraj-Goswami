import { MERCHANT_NAME, MERCHANT_UPI_ID, jsonResponse } from './_lib.js';

export async function onRequestGet({ env }) {
  const keyId = String(env?.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(env?.RAZORPAY_KEY_SECRET || '').trim();
  return jsonResponse({
    keyId,
    configured: Boolean(keyId && keySecret),
    upiId: MERCHANT_UPI_ID,
    merchantName: MERCHANT_NAME,
  });
}
