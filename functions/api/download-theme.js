import { verifyDownloadToken } from './_lib.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const token = String(url.searchParams.get('token') || '').trim();
  const secret = String(env?.RAZORPAY_KEY_SECRET || '').trim();

  if (!token || !secret) {
    return new Response(
      'Download token invalid or missing. WhatsApp par contact karo: https://wa.me/917289056643',
      { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }

  const verified = await verifyDownloadToken(secret, token);
  if (!verified) {
    return new Response(
      'Is link ki validity khatam ho gayi hai ya token invalid hai. WhatsApp par contact karo: https://wa.me/917289056643',
      { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }

  const assetUrl = new URL('/assets/downloads/surajrank-pro.zip', url.origin);
  const assetRes = await env.ASSETS.fetch(new Request(assetUrl.toString()));
  if (!assetRes.ok) {
    return new Response('File not found. WhatsApp par contact karo: https://wa.me/917289056643', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  return new Response(assetRes.body, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="SurajRank-Pro.zip"',
      'Cache-Control': 'no-cache, must-revalidate',
    },
  });
}
