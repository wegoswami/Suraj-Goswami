/**
 * ============================================================
 * SURAJ GOSWAMI — MULTI-DOMAIN CONFIGURATION
 * Works on: surajgoswami.pro | surajgoswami.info | surajgoswami.online
 * Future domains: Just add Hostinger → no code changes needed!
 * ============================================================
 */

(function () {
  'use strict';

  // ─── All your domains ───────────────────────────────────────
  // PRIMARY domain = the one Google indexes (canonical)
  // Add any future domain to the list below and it auto-works!
  const PRIMARY_DOMAIN = 'surajgoswami.pro';

  const ALL_DOMAINS = [
    'surajgoswami.pro',     // Primary
    'surajgoswami.info',    // Secondary
    'surajgoswami.online',  // Tertiary
    // 'surajgoswami.com',  // Add future domains here anytime
    // 'surajdigital.in',
  ];

  const currentHost = window.location.hostname.replace(/^www\./, '');

  // ─── Auto-fix canonical tag ──────────────────────────────────
  // Ensures every domain shows canonical pointing to primary domain
  // This prevents duplicate content SEO issues
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) {
    const path = window.location.pathname + window.location.search;
    canonical.href = 'https://' + PRIMARY_DOMAIN + path;
  }

  // ─── Auto-fix Schema URLs ────────────────────────────────────
  document.querySelectorAll('script[type="application/ld+json"]').forEach(script => {
    try {
      let json = script.textContent;
      ALL_DOMAINS.forEach(d => {
        json = json.replace(new RegExp('https://' + d.replace('.', '\\.'), 'g'),
                            'https://' + PRIMARY_DOMAIN);
      });
      script.textContent = json;
    } catch (e) {}
  });

  // ─── Auto Open Graph fix ─────────────────────────────────────
  document.querySelectorAll('meta[property="og:url"]').forEach(meta => {
    const path = window.location.pathname;
    meta.content = 'https://' + PRIMARY_DOMAIN + path;
  });

  // ─── Domain badge in footer (optional) ───────────────────────
  const domainBadge = document.getElementById('current-domain-badge');
  if (domainBadge) {
    domainBadge.textContent = currentHost;
  }

  // ─── Expose config globally for other scripts ─────────────────
  window.SGD = {
    primaryDomain: PRIMARY_DOMAIN,
    currentDomain: currentHost,
    allDomains: ALL_DOMAINS,
    isPrimary: currentHost === PRIMARY_DOMAIN,
  };

})();
