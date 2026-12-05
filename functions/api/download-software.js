/* ============================================================
   PRIVATE GITHUB RELEASE DOWNLOAD PROXY
   Streams compiled .exe / .zip / .apk from private GitHub repos
   using server-side GITHUB_TOKEN without exposing token or code.
   ============================================================ */

export const SOFTWARE_CATALOG = {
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

function getGhHeaders(token, accept = 'application/vnd.github+json') {
  return {
    Authorization: `Bearer ${token}`,
    Accept: accept,
    'User-Agent': 'SurajGoswamiDigital/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function resolvePrivateAsset(spec, token) {
  const urls = [
    `https://api.github.com/repos/${spec.owner}/${spec.repo}/releases/tags/${spec.tag}`,
    `https://api.github.com/repos/${spec.owner}/${spec.repo}/releases/latest`,
  ];

  for (const apiUrl of urls) {
    const relRes = await fetch(apiUrl, { headers: getGhHeaders(token) });
    if (!relRes.ok) continue;
    const rel = await relRes.json().catch(() => null);
    const assets = Array.isArray(rel?.assets) ? rel.assets : [];
    const exact = assets.find((a) => a && a.name === spec.filename);
    if (exact) return exact;
    const byExt = assets.find((a) => a && typeof a.name === 'string' && a.name.toLowerCase().endsWith(spec.ext));
    if (byExt) return byExt;
  }
  return null;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const appKey = String(url.searchParams.get('app') || '').trim().toLowerCase();
  const spec = SOFTWARE_CATALOG[appKey];

  if (!spec) {
    return new Response('Invalid software package requested.', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const token = String(env?.GITHUB_TOKEN || '').trim();
  if (!token) {
    return new Response(
      'Server download token (GITHUB_TOKEN) is not configured yet. Please contact support on WhatsApp: https://wa.me/917289056643',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const asset = await resolvePrivateAsset(spec, token);
    if (!asset || !asset.url) {
      return new Response(
        'Software build not found in release assets. Contact WhatsApp: https://wa.me/917289056643',
        { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
      );
    }

    const assetApiRes = await fetch(asset.url, {
      method: 'GET',
      headers: getGhHeaders(token, 'application/octet-stream'),
      redirect: 'manual',
    });

    let upstreamRes = assetApiRes;
    const location = assetApiRes.headers.get('location');
    if (assetApiRes.status >= 300 && assetApiRes.status < 400 && location) {
      // Do NOT send Authorization header to pre-signed GitHub/S3 asset URL
      upstreamRes = await fetch(location, {
        method: request.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: { 'User-Agent': 'SurajGoswamiDigital/1.0' },
      });
    }

    if (!upstreamRes.ok) {
      return new Response(
        `Download temporarily unavailable (HTTP ${upstreamRes.status}). Contact WhatsApp: https://wa.me/917289056643`,
        { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
      );
    }

    const downloadName = asset.name || spec.filename;
    const headers = new Headers({
      'Content-Type': spec.mime || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${downloadName}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    const contentLength = upstreamRes.headers.get('content-length') || (asset.size ? String(asset.size) : '');
    if (contentLength) {
      headers.set('Content-Length', contentLength);
    }

    return new Response(request.method === 'HEAD' ? null : upstreamRes.body, {
      status: 200,
      headers,
    });
  } catch {
    return new Response(
      'Could not fetch release build. Please try again or contact WhatsApp: https://wa.me/917289056643',
      { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
}
