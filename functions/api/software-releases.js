/* ============================================================
   LIVE SOFTWARE RELEASES FEED (AUTOMATIC VERSION & UPDATE SYNC)
   Reads latest release info from private GitHub repos using
   server-side GITHUB_TOKEN without exposing token or source code.
   ============================================================ */

const REPOS = {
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

function mbLabel(bytes, fallbackMb) {
  if (typeof bytes === 'number' && bytes > 0) {
    const mb = bytes / (1024 * 1024);
    return mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
  }
  return `${fallbackMb} MB`;
}

function cleanNotes(body) {
  return String(body || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#*_`>]/g, '')
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4)
    .join(' · ')
    .slice(0, 260);
}

async function fetchRepoRelease(cfg, token) {
  const fallback = {
    name: cfg.name,
    version: cfg.fallbackTag,
    published_at: '',
    notes: '',
    source: 'default',
    downloads: Object.fromEntries(
      Object.entries(cfg.assets).map(([ext, meta]) => [
        ext,
        {
          url: `/api/download-software?app=${meta.appKey}`,
          size_label: `${meta.fallbackSizeMb} MB`,
          filename: '',
        },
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
          size_label: mbLabel(found?.size, meta.fallbackSizeMb),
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
      // try fallback url
    }
  }
  return fallback;
}

export async function onRequestGet({ env }) {
  const token = String(env?.GITHUB_TOKEN || '').trim().replace(/^["']|["']$/g, '');
  const [pc, android] = await Promise.all([
    fetchRepoRelease(REPOS.pc, token),
    fetchRepoRelease(REPOS.android, token),
  ]);

  return new Response(
    JSON.stringify({
      success: true,
      synced_at: new Date().toISOString(),
      apps: { pc, android },
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
}
