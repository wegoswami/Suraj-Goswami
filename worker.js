/* ============================================================
   SURAJ GOSWAMI DIGITAL — CLOUDFLARE WORKER ENTRY (worker.js)
   Unlocks Runtime Env Vars + KV + /api/* Gateway on Workers
   ============================================================ */

import { onRequestGet as paymentConfigGet } from './functions/api/payment-config.js';
import { onRequestPost as createOrderPost } from './functions/api/create-order.js';
import { onRequestPost as verifyPaymentPost } from './functions/api/verify-payment.js';
import { onRequestGet as orderStatusGet } from './functions/api/order-status.js';
import { onRequestGet as orderLookupGet } from './functions/api/order-lookup.js';
import { onRequestPost as upiIntentPost } from './functions/api/upi-intent.js';
import { onRequestPost as upiSubmitPost } from './functions/api/upi-submit.js';
import { onRequestGet as downloadThemeGet } from './functions/api/download-theme.js';
import { onRequestPost as razorpayWebhookPost } from './functions/api/razorpay-webhook.js';
import { onRequestOptions as contactOptions, onRequestPost as contactPost } from './functions/api/contact.js';
import { onRequestOptions as saveLeadOptions, onRequestPost as saveLeadPost } from './functions/api/save-lead.js';
import { onRequestOptions as verifyLicOptions, onRequestGet as verifyLicGet, onRequestPost as verifyLicPost } from './functions/api/verify-license.js';
import { onRequestGet as downloadSoftwareGet } from './functions/api/download-software.js';
import { onRequestGet as softwareReleasesGet } from './functions/api/software-releases.js';
import { onRequestPost as resendLicenseEmailPost } from './functions/api/resend-license-email.js';

const REDIRECTS = {
  '/web-development': '/blogs/web-development-services-complete-guide-for-modern-businesses.html',
  '/web-hosting': '/web-hosting-india.html',
  '/wordpress-developer': '/blogs/wordpress-developer-guide-build-professional-websites.html',
  '/website-developer': '/blogs/website-developer-in-india-expert-web-services.html',
  '/how-to-rank-your-website-on-google': '/blogs/how-to-rank-your-website-on-google-a-complete-beginners-seo-guide.html',
  '/how-to-rank-my-website-in-google': '/blogs/how-to-rank-my-website-in-google-12-proven-seo-tips-that-work.html',
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();
    const fnCtx = {
      request,
      env,
      waitUntil: ctx && typeof ctx.waitUntil === 'function' ? ctx.waitUntil.bind(ctx) : () => {},
    };

    // ─── API & Legacy PHP Endpoint Routing ───────────────────
    if ((pathname === '/api/payment-config' || pathname === '/assets/php/payment-config.php') && method === 'GET') {
      return paymentConfigGet(fnCtx);
    }
    if ((pathname === '/api/create-order' || pathname === '/assets/php/create-order.php') && method === 'POST') {
      return createOrderPost(fnCtx);
    }
    if ((pathname === '/api/verify-payment' || pathname === '/assets/php/verify-payment.php') && method === 'POST') {
      return verifyPaymentPost(fnCtx);
    }
    if ((pathname === '/api/order-status' || pathname === '/assets/php/order-status.php') && method === 'GET') {
      return orderStatusGet(fnCtx);
    }
    if ((pathname === '/api/order-lookup' || pathname === '/assets/php/order-lookup.php') && method === 'GET') {
      return orderLookupGet(fnCtx);
    }
    if ((pathname === '/api/upi-intent' || pathname === '/assets/php/upi-intent.php') && method === 'POST') {
      return upiIntentPost(fnCtx);
    }
    if ((pathname === '/api/upi-submit' || pathname === '/assets/php/upi-submit.php') && method === 'POST') {
      return upiSubmitPost(fnCtx);
    }
    if (pathname === '/api/download-theme' && method === 'GET') {
      return downloadThemeGet(fnCtx);
    }
    if (pathname === '/api/download-software' && (method === 'GET' || method === 'HEAD')) {
      return downloadSoftwareGet(fnCtx);
    }
    if (pathname === '/api/software-releases' && method === 'GET') {
      return softwareReleasesGet(fnCtx);
    }
    if (pathname === '/api/resend-license-email' && method === 'POST') {
      return resendLicenseEmailPost(fnCtx);
    }
    if (pathname === '/api/razorpay-webhook' && method === 'POST') {
      return razorpayWebhookPost(fnCtx);
    }
    if (pathname === '/api/contact' || pathname === '/assets/php/contact.php') {
      if (method === 'OPTIONS') return contactOptions(fnCtx);
      if (method === 'POST') return contactPost(fnCtx);
    }
    if (pathname === '/api/save-lead' || pathname === '/assets/php/save-lead.php') {
      if (method === 'OPTIONS') return saveLeadOptions(fnCtx);
      if (method === 'POST') return saveLeadPost(fnCtx);
    }
    if (pathname === '/api/verify-license' || pathname === '/v1/license/verify') {
      if (method === 'OPTIONS') return verifyLicOptions(fnCtx);
      if (method === 'GET') return verifyLicGet(fnCtx);
      if (method === 'POST') return verifyLicPost(fnCtx);
    }

    // ─── Block direct static access to raw PHP/config files ──
    const lowerPath = pathname.toLowerCase();
    if (lowerPath.startsWith('/assets/php/') || lowerPath.endsWith('.php') || lowerPath.endsWith('.htaccess')) {
      return new Response('Forbidden', { status: 403 });
    }

    // ─── Short SEO Redirects ─────────────────────────────────
    const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    if (REDIRECTS[cleanPath]) {
      return Response.redirect(new URL(REDIRECTS[cleanPath], url.origin).toString(), 301);
    }

    // ─── Static Assets via Cloudflare ASSETS Binding ─────────
    if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      const fetchAsset = (targetPath) => {
        const targetUrl = new URL(targetPath + url.search, url.origin);
        return env.ASSETS.fetch(
          new Request(targetUrl.toString(), {
            method: method === 'HEAD' ? 'HEAD' : 'GET',
            headers: request.headers,
          })
        );
      };

      if (pathname === '/' || pathname === '') {
        return fetchAsset('/index.html');
      }

      if (pathname.endsWith('/')) {
        const dirRes = await fetchAsset(pathname + 'index.html');
        if (dirRes.status !== 404) return dirRes;
        const cleanHtmlRes = await fetchAsset(cleanPath + '.html');
        if (cleanHtmlRes.status !== 404) return cleanHtmlRes;
      }

      const res = await env.ASSETS.fetch(request);
      if (res.status === 404 && !pathname.includes('.')) {
        const htmlRes = await fetchAsset(cleanPath + '.html');
        if (htmlRes.status !== 404) return htmlRes;
        const idxRes = await fetchAsset(cleanPath + '/index.html');
        if (idxRes.status !== 404) return idxRes;
      }
      return res;
    }

    return new Response('Not Found', { status: 404 });
  },
};
