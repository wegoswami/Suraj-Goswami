/* ============================================================
   SURAJ GOSWAMI DIGITAL — LIVE SITE-WIDE RAZORPAY & AUTO-UPI
   ============================================================ */
(function () {
  if (window.__SGD_RZP_LIVE_INIT) return;
  window.__SGD_RZP_LIVE_INIT = true;

  const isPaymentPage = /(?:^|\/)payment(?:\.html)?$/i.test(window.location.pathname);
  const isAdminPage = /(?:^|\/)admin(?:\.html)?$/i.test(window.location.pathname);
  if (isPaymentPage || isAdminPage) return;

  const MERCHANT_NAME = 'Suraj Goswami Digital';
  const MERCHANT_EMAIL = 'suraj@surajgoswami.pro';
  const OWNER_PHONE = '917289056643';
  const MERCHANT_UPI = 'suraj1461997-3@okhdfcbank';

  const basePrefix = window.location.pathname.includes('/blogs/') ? '../' : '';
  const apiUrl = (p) => basePrefix + p.replace(/^\/+/, '');

  let cachedConfig = null;
  let activeOrderId = '';
  let pollTimer = null;
  let completed = false;
  const VALID_COUPONS = { FIRST10: 10, WELCOME10: 10 };
  const COUPON_STORAGE_KEY = 'sgd_coupon_v1';
  let lastSuccessOrder = null;
  let modalState = {
    basePlan: 'Professional Website',
    baseAmount: 14999,
    mode: 'full',
    note: '',
    currentPlan: 'Professional Website',
    preDiscountAmount: 14999,
    discount: 0,
    coupon: '',
    currentAmount: 14999,
    items: [],
  };

  function injectStyles() {
    if (document.getElementById('sgd-rzp-styles')) return;
    const style = document.createElement('style');
    style.id = 'sgd-rzp-styles';
    style.textContent = `
      .sgd-rzp-overlay{position:fixed;inset:0;z-index:9990;background:rgba(5,10,20,0.78);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:16px;overflow-y:auto;}
      .sgd-rzp-overlay.open{display:flex;}
      .sgd-rzp-modal{background:var(--surface,#11192B);color:var(--text,#F8FAFC);border:1px solid var(--border,rgba(148,163,184,0.2));border-radius:18px;width:100%;max-width:480px;max-height:92vh;overflow-y:auto;padding:24px 22px;position:relative;box-shadow:0 24px 64px rgba(0,0,0,0.55);font-family:var(--font-body,sans-serif);}
      .sgd-rzp-close{position:absolute;top:14px;right:14px;width:34px;height:34px;border-radius:50%;background:var(--bg-2,#0B1120);border:1px solid var(--border);color:var(--text);font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;}
      .sgd-rzp-close:hover{border-color:var(--accent,#0EA5E9);color:var(--accent,#0EA5E9);}
      .sgd-rzp-badge{display:inline-flex;align-items:center;gap:6px;font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#10B981;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.28);padding:4px 10px;border-radius:99px;margin-bottom:8px;}
      .sgd-rzp-title{font-family:var(--font-display,sans-serif);font-size:1.25rem;font-weight:800;margin:0 36px 4px 0;line-height:1.25;}
      .sgd-rzp-sub{font-size:0.84rem;color:var(--text-muted,#94A3B8);margin-bottom:14px;}
      .sgd-rzp-split{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;}
      .sgd-rzp-split-btn{text-align:left;padding:10px 11px;border-radius:10px;border:1.5px solid var(--border);background:var(--bg-2,#0B1120);color:var(--text);cursor:pointer;font-family:inherit;}
      .sgd-rzp-split-btn.active{border-color:var(--primary,#2563EB);background:rgba(37,99,235,0.14);}
      .sgd-rzp-split-btn strong{display:block;font-size:0.83rem;line-height:1.35;}
      .sgd-rzp-split-btn strong span{display:inline;white-space:nowrap;}
      .sgd-rzp-split-btn > span{display:block;font-size:0.71rem;color:var(--text-muted);margin-top:2px;}
      .sgd-rzp-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
      .sgd-rzp-field{margin-bottom:10px;}
      .sgd-rzp-field label{display:block;font-size:0.76rem;font-weight:600;color:var(--text-muted);margin-bottom:4px;}
      .sgd-rzp-field input,.sgd-rzp-field select{width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-2,#0B1120);color:var(--text);font-size:0.88rem;font-family:inherit;box-sizing:border-box;}
      .sgd-rzp-summary{display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border-radius:10px;background:var(--bg-2,#0B1120);border:1px solid var(--border);margin:10px 0 12px;}
      .sgd-rzp-btn{width:100%;padding:13px 16px;border-radius:10px;border:none;font-size:0.94rem;font-weight:700;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;font-family:inherit;transition:transform 0.15s ease;}
      .sgd-rzp-btn:hover{transform:translateY(-1px);}
      .sgd-rzp-btn:disabled{opacity:0.6;cursor:not-allowed;transform:none;}
      .sgd-rzp-btn-upi{background:linear-gradient(135deg,#059669,#10B981,#0EA5E9);box-shadow:0 6px 20px rgba(16,185,129,0.3);}
      .sgd-rzp-btn-card{background:linear-gradient(135deg,#1D4ED8,#4F46E5);margin-top:8px;box-shadow:0 6px 20px rgba(37,99,235,0.28);}
      .sgd-rzp-alert{display:none;padding:10px 12px;border-radius:8px;font-size:0.8rem;line-height:1.45;margin-bottom:10px;}
      .sgd-rzp-poll{display:none;padding:10px 12px;border-radius:8px;background:rgba(14,165,233,0.12);border:1px solid rgba(14,165,233,0.35);font-size:0.8rem;line-height:1.45;margin-bottom:10px;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;}
      .sgd-rzp-poll.show{display:flex;}
      .sgd-rzp-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid var(--border);font-size:0.75rem;color:var(--text-muted);}
      .sgd-rzp-fallback{display:none;margin-top:12px;padding:12px;border-radius:10px;background:var(--bg-2);border:1px dashed var(--accent,#0EA5E9);text-align:center;}
      .sgd-rzp-fallback.show{display:block;}
      @media (max-width:480px){
        .sgd-rzp-modal{padding:20px 15px;}
        .sgd-rzp-split,.sgd-rzp-grid2{grid-template-columns:1fr;}
      }
    `;
    document.head.appendChild(style);
  }

  function ensureRazorpaySdk() {
    if (typeof window.Razorpay === 'function') return Promise.resolve(true);
    return new Promise((resolve) => {
      const existing = document.querySelector('script[src*="checkout.razorpay.com"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(typeof window.Razorpay === 'function'), { once: true });
        existing.addEventListener('error', () => resolve(false), { once: true });
        setTimeout(() => resolve(typeof window.Razorpay === 'function'), 8000);
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve(typeof window.Razorpay === 'function');
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  function buildCandidateUrls(primary, fallback) {
    const raw = [];
    if (window.location.protocol && window.location.protocol.startsWith('http')) {
      raw.push('/' + String(primary || '').replace(/^\/+/, ''));
    }
    raw.push(apiUrl(primary));
    if (fallback) {
      if (window.location.protocol && window.location.protocol.startsWith('http')) {
        raw.push('/' + String(fallback).replace(/^\/+/, ''));
      }
      raw.push(apiUrl(fallback));
    }
    return Array.from(new Set(raw.filter(Boolean)));
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function postJson(primary, fallback, payload) {
    const urls = buildCandidateUrls(primary, fallback);
    let lastStatus = 0;
    for (let attempt = 0; attempt < 2; attempt++) {
      let sawTransient = false;
      for (const url of urls) {
        try {
          const res = await fetch(url, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            cache: 'no-store',
            body: JSON.stringify(payload),
          });
          lastStatus = res.status;
          const raw = await res.text();
          if (res.status === 502 || res.status === 503 || res.status === 504) {
            sawTransient = true;
            continue;
          }
          if (res.status === 404 || res.status === 405 || !raw || !raw.trim()) continue;
          const trimmed = raw.trim();
          if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
            sawTransient = true;
            continue;
          }
          return JSON.parse(trimmed);
        } catch {
          sawTransient = true;
        }
      }
      if (!sawTransient || attempt === 1) break;
      await sleep(850);
    }
    const hint = (lastStatus && lastStatus !== 404 && lastStatus !== 405) ? ` (HTTP ${lastStatus})` : '';
    return { success: false, unavailable: true, msg: hint ? ('Gateway busy' + hint) : 'Instant Direct UPI Active' };
  }

  async function getJson(primary, fallback) {
    const urls = buildCandidateUrls(primary, fallback);
    for (const url of urls) {
      try {
        const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) continue;
        const raw = await res.text();
        if (!raw || !raw.trim().startsWith('{')) continue;
        return JSON.parse(raw);
      } catch {
        // try fallback
      }
    }
    return null;
  }

  async function loadConfig() {
    if (cachedConfig) return cachedConfig;
    const t = Date.now();
    cachedConfig = await getJson('api/payment-config?t=' + t, 'assets/php/payment-config.php?t=' + t);
    return cachedConfig;
  }

  function buildModalDom() {
    injectStyles();
    if (document.getElementById('sgd-rzp-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'sgd-rzp-overlay';
    overlay.className = 'sgd-rzp-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
      <div class="sgd-rzp-modal">
        <button type="button" class="sgd-rzp-close" id="sgd-rzp-close" aria-label="Close">✕</button>
        <div id="sgd-rzp-form-view">
          <div class="sgd-rzp-badge">⚡ Live Razorpay · Auto-Verified UPI</div>
          <h3 class="sgd-rzp-title" id="sgd-rzp-title">Instant Project Checkout</h3>
          <p class="sgd-rzp-sub" id="sgd-rzp-sub">Pay securely via UPI (GPay / PhonePe / Paytm), Cards, or Net Banking.</p>

          <div class="sgd-rzp-field" id="sgd-rzp-plan-wrap" style="display:none;">
            <label for="sgd-rzp-plan-select">Choose Package</label>
            <select id="sgd-rzp-plan-select">
              <option value="7999|Starter Website">Starter Website — ₹7,999</option>
              <option value="14999|Professional Website" selected>Professional Website — ₹14,999</option>
              <option value="29999|Business Website">Business &amp; E-Commerce — ₹29,999</option>
              <option value="5999|SEO Starter (1 Month)">SEO Starter (1 Month) — ₹5,999</option>
              <option value="4999|Ready-Made Website">24h Ready-Made Website — ₹4,999</option>
              <option value="1999|SurajRank Pro WordPress Theme">SurajRank Pro Theme — ₹1,999</option>
              <option value="149|Hybrid Anime AI (PC) — Monthly Pro Key">Hybrid Anime AI (PC) Monthly Key — ₹149/mo</option>
              <option value="999|Hybrid Anime AI (PC) — Yearly Pro Key">Hybrid Anime AI (PC) Yearly Key — ₹999/yr</option>
              <option value="149|Anime Buddy (Android) — Monthly Pro Key">Anime Buddy (Android) Monthly Key — ₹149/mo</option>
              <option value="999|Anime Buddy (Android) — Yearly Pro Key">Anime Buddy (Android) Yearly Key — ₹999/yr</option>
            </select>
          </div>

          <div class="sgd-rzp-split" id="sgd-rzp-split">
            <button type="button" class="sgd-rzp-split-btn active" id="sgd-rzp-mode-full">
              <strong>💯 Full Payment (<span id="sgd-rzp-full-lbl">₹14,999</span>)</strong>
              <span>Priority Start + Free Consult</span>
            </button>
            <button type="button" class="sgd-rzp-split-btn" id="sgd-rzp-mode-adv">
              <strong>⚡ 50% Advance (<span id="sgd-rzp-adv-lbl">₹7,500</span>)</strong>
              <span>Slot book, baaki 50% delivery par</span>
            </button>
          </div>

          <div class="sgd-rzp-grid2">
            <div class="sgd-rzp-field">
              <label for="sgd-rzp-name">Aapka Naam *</label>
              <input type="text" id="sgd-rzp-name" placeholder="Full name" required>
            </div>
            <div class="sgd-rzp-field">
              <label for="sgd-rzp-phone">WhatsApp Number *</label>
              <input type="tel" id="sgd-rzp-phone" placeholder="9876543210" required>
            </div>
          </div>

          <div class="sgd-rzp-grid2">
            <div class="sgd-rzp-field">
              <label for="sgd-rzp-email">Email (Auto Pro Key + Updates)</label>
              <input type="email" id="sgd-rzp-email" placeholder="you@email.com">
            </div>
            <div class="sgd-rzp-field">
              <label for="sgd-rzp-note">Project Note</label>
              <input type="text" id="sgd-rzp-note" placeholder="e.g. Clinic website">
            </div>
          </div>

          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <input type="text" id="sgd-rzp-coupon-in" placeholder="Promo code (e.g. FIRST10 for 10% OFF)" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg-2,#0B1120);color:var(--text);font-size:0.8rem;text-transform:uppercase;">
            <button type="button" id="sgd-rzp-coupon-btn" class="btn btn-sm btn-outline" style="padding:7px 12px;font-size:0.76rem;">Apply</button>
          </div>
          <div id="sgd-rzp-coupon-msg" style="display:none;font-size:0.74rem;margin-bottom:8px;"></div>

          <div class="sgd-rzp-summary">
            <div>
              <div style="font-size:0.72rem;color:var(--text-muted);" id="sgd-rzp-sum-plan">Professional Website</div>
              <div style="font-size:0.72rem;color:#10B981;" id="sgd-rzp-sum-note">Instant WhatsApp Receipt Included</div>
            </div>
            <div style="font-family:var(--font-display);font-size:1.35rem;font-weight:800;color:var(--accent,#0EA5E9);" id="sgd-rzp-sum-amt">₹14,999</div>
          </div>

          <div class="sgd-rzp-alert" id="sgd-rzp-alert"></div>
          <div class="sgd-rzp-poll" id="sgd-rzp-poll">
            <span id="sgd-rzp-poll-txt">🔄 Auto-verify active — payment done hote hi receipt khud fetch hogi.</span>
            <button type="button" id="sgd-rzp-check-now" class="btn btn-sm btn-outline" style="padding:5px 10px;font-size:0.74rem;">Check Now</button>
          </div>

          <button type="button" class="sgd-rzp-btn sgd-rzp-btn-upi" id="sgd-rzp-pay-upi">
            ⚡ Pay via UPI (GPay / PhonePe — Auto-Verify)
          </button>
          <button type="button" class="sgd-rzp-btn sgd-rzp-btn-card" id="sgd-rzp-pay-card">
            🔒 Pay via Card / NetBanking / Wallets
          </button>

          <div class="sgd-rzp-fallback" id="sgd-rzp-fallback">
            <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;">
              Direct UPI ID: <strong style="color:var(--accent);">${MERCHANT_UPI}</strong>
            </div>
            <a id="sgd-rzp-upi-deep" href="#" class="btn btn-sm btn-primary" style="width:100%;justify-content:center;margin-bottom:8px;">📲 Open UPI App Directly</a>
            <div style="display:flex;gap:6px;">
              <input type="text" id="sgd-rzp-utr" placeholder="12-digit UTR number" style="flex:1;padding:8px 10px;border-radius:6px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:0.82rem;">
              <button type="button" id="sgd-rzp-utr-btn" class="btn btn-sm btn-wa">Confirm UTR</button>
            </div>
          </div>

          <div class="sgd-rzp-foot">
            <span>🔒 256-bit SSL · Razorpay Verified</span>
            <a id="sgd-rzp-fullpage-link" href="${apiUrl('payment.html')}" style="color:var(--accent);font-weight:600;">Open Full Payment Page →</a>
          </div>
        </div>

        <div id="sgd-rzp-success-view" style="display:none;text-align:center;padding:12px 4px;">
          <div style="font-size:3rem;margin-bottom:8px;">✅</div>
          <h3 style="font-family:var(--font-display);font-size:1.4rem;color:#10B981;margin-bottom:6px;">Payment Confirmed!</h3>
          <p id="sgd-rzp-succ-note" style="font-size:0.86rem;color:var(--text-muted);margin-bottom:14px;">Order verify ho gaya hai! Ab WhatsApp par slip send kar dein.</p>
          <div style="text-align:left;background:var(--bg-2);border:1px solid var(--border);border-radius:10px;padding:12px 14px;font-size:0.84rem;margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border);"><span style="color:var(--text-muted);">Order / Pay ID</span><strong id="sgd-rzp-succ-id" style="word-break:break-all;">—</strong></div>
            <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border);"><span style="color:var(--text-muted);">Service</span><strong id="sgd-rzp-succ-plan">—</strong></div>
            <div style="display:flex;justify-content:space-between;padding:5px 0;"><span style="color:var(--text-muted);">Amount Paid</span><strong id="sgd-rzp-succ-amt" style="color:#10B981;">—</strong></div>
          </div>
          <div id="sgd-rzp-lic-box" style="display:none;text-align:left;background:rgba(16,185,129,0.09);border:1px solid rgba(16,185,129,0.4);border-radius:12px;padding:13px 14px;margin-bottom:12px;">
            <div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#10B981;margin-bottom:6px;">🔑 Your Pro License Key (PC &amp; Android)</div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <code id="sgd-rzp-lic-key" style="flex:1;min-width:170px;font-family:var(--font-mono,monospace);font-size:0.95rem;font-weight:800;color:var(--text);background:var(--surface);padding:8px 10px;border-radius:7px;border:1px solid var(--border);letter-spacing:0.04em;">EV-XXXX-XXXX-XXXX-XXXX</code>
              <button type="button" id="sgd-rzp-lic-copy" class="btn btn-sm btn-primary" style="white-space:nowrap;">📋 Copy Key</button>
            </div>
            <div id="sgd-rzp-lic-meta" style="font-size:0.74rem;color:#10B981;margin-top:6px;">Saved automatically in your browser Pro Hub.</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px;">
              <a href="${apiUrl('api/download-software?app=hybrid-anime-pc-exe')}" class="btn btn-sm btn-outline" style="justify-content:center;font-size:0.74rem;">⬇️ Windows (.exe)</a>
              <a href="${apiUrl('api/download-software?app=hybrid-anime-pc-zip')}" class="btn btn-sm btn-outline" style="justify-content:center;font-size:0.74rem;">📦 Portable (.zip)</a>
              <a href="${apiUrl('api/download-software?app=anime-buddy-apk')}" class="btn btn-sm btn-outline" style="justify-content:center;font-size:0.74rem;">📱 Android (.apk)</a>
              <button type="button" id="sgd-rzp-pass-btn" class="btn btn-sm btn-outline" style="justify-content:center;font-size:0.74rem;">💾 Pro Pass (.txt)</button>
            </div>
            <div style="display:flex;gap:6px;margin-top:9px;flex-wrap:wrap;">
              <input type="email" id="sgd-rzp-resend-email" placeholder="Email for key & future updates" style="flex:1;min-width:160px;padding:7px 9px;border-radius:7px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:0.76rem;">
              <button type="button" id="sgd-rzp-resend-btn" class="btn btn-sm btn-outline" style="font-size:0.74rem;">📧 Email Kit</button>
            </div>
            <div id="sgd-rzp-resend-msg" style="display:none;font-size:0.73rem;margin-top:6px;"></div>
            <a id="sgd-rzp-hub-link" href="${apiUrl('software.html#my-pro-hub')}" class="btn btn-sm btn-primary" style="width:100%;justify-content:center;margin-top:9px;">🚀 Open My Pro Hub &amp; Latest Updates →</a>
            <div style="font-size:0.73rem;color:var(--text-muted);margin-top:6px;">App ke <strong>⚙ Settings → Pro Key</strong> mein paste karein aur Premium Cloud AI, Vision &amp; Voice unlock karein.</div>
          </div>
          <a id="sgd-rzp-dl-btn" href="#" class="btn btn-primary" style="display:none;width:100%;justify-content:center;margin-bottom:10px;" target="_blank">⬇️ Download SurajRank Pro (ZIP)</a>
          <a id="sgd-rzp-wa-btn" href="https://wa.me/${OWNER_PHONE}" target="_blank" rel="noopener noreferrer" class="btn btn-wa" style="width:100%;justify-content:center;margin-bottom:10px;">📲 Send Order to Suraj on WhatsApp</a>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" id="sgd-rzp-pdf-btn" class="btn btn-sm btn-outline" style="justify-content:center;">🖨️ Print / PDF Receipt</button>
            <button type="button" id="sgd-rzp-txt-btn" class="btn btn-sm btn-outline" style="justify-content:center;">📄 Download .TXT</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('sgd-rzp-close').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal(); });

    document.getElementById('sgd-rzp-mode-full').addEventListener('click', () => {
      modalState.mode = 'full';
      syncModalUI();
    });
    document.getElementById('sgd-rzp-mode-adv').addEventListener('click', () => {
      modalState.mode = 'advance';
      syncModalUI();
    });
    document.getElementById('sgd-rzp-plan-select').addEventListener('change', (e) => {
      const parts = String(e.target.value || '').split('|');
      modalState.baseAmount = parseInt(parts[0], 10) || 14999;
      modalState.basePlan = parts[1] || 'Website Package';
      syncModalUI();
    });

    document.getElementById('sgd-rzp-pay-upi').addEventListener('click', () => startRazorpay('upi'));
    document.getElementById('sgd-rzp-pay-card').addEventListener('click', () => startRazorpay('all'));
    document.getElementById('sgd-rzp-check-now').addEventListener('click', () => checkStatusNow(true));
    document.getElementById('sgd-rzp-utr-btn').addEventListener('click', submitFallbackUpi);
    document.getElementById('sgd-rzp-upi-deep').addEventListener('click', trackUpiDeepIntent);
    document.getElementById('sgd-rzp-coupon-btn').addEventListener('click', () => {
      const code = document.getElementById('sgd-rzp-coupon-in').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const msgEl = document.getElementById('sgd-rzp-coupon-msg');
      if (!code) {
        modalState.coupon = '';
        try { localStorage.removeItem(COUPON_STORAGE_KEY); } catch {}
        msgEl.style.display = 'none';
      } else if (VALID_COUPONS[code]) {
        modalState.coupon = code;
        try { localStorage.setItem(COUPON_STORAGE_KEY, code); } catch {}
        msgEl.textContent = `✅ ${code} applied (${VALID_COUPONS[code]}% OFF)!`;
        msgEl.style.color = '#10B981';
        msgEl.style.display = 'block';
      } else {
        msgEl.textContent = 'Invalid code. Try FIRST10 for 10% OFF.';
        msgEl.style.color = '#F87171';
        msgEl.style.display = 'block';
      }
      syncModalUI();
    });
    document.getElementById('sgd-rzp-pdf-btn').addEventListener('click', () => {
      if (window.SGDReceipts && lastSuccessOrder) window.SGDReceipts.printReceipt(lastSuccessOrder);
    });
    document.getElementById('sgd-rzp-txt-btn').addEventListener('click', () => {
      if (window.SGDReceipts && lastSuccessOrder) window.SGDReceipts.downloadTextReceipt(lastSuccessOrder);
    });
    document.getElementById('sgd-rzp-lic-copy').addEventListener('click', () => {
      const k = document.getElementById('sgd-rzp-lic-key')?.textContent.trim();
      const b = document.getElementById('sgd-rzp-lic-copy');
      if (!k) return;
      navigator.clipboard.writeText(k).then(() => {
        if (b) {
          b.textContent = '✅ Copied!';
          setTimeout(() => { b.textContent = '📋 Copy Key'; }, 2200);
        }
      }).catch(() => {});
    });
    document.getElementById('sgd-rzp-pass-btn').addEventListener('click', () => {
      if (!lastSuccessOrder) return;
      const lines = [
        'SURAJ GOSWAMI DIGITAL — PRO SOFTWARE PASS',
        '==========================================',
        'Product       : ' + (lastSuccessOrder.product || 'Hybrid Anime AI / Anime Buddy'),
        'Pro Key       : ' + (lastSuccessOrder.licenseKey || ''),
        'Order ID      : ' + (lastSuccessOrder.orderId || ''),
        'Payment Ref   : ' + (lastSuccessOrder.paymentId || ''),
        lastSuccessOrder.licenseExpiresAt ? ('Valid Until   : ' + new Date(lastSuccessOrder.licenseExpiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })) : '',
        '------------------------------------------',
        'MY PRO HUB (Auto Updates & Recovery):',
        'https://surajgoswami.pro/software.html?key=' + encodeURIComponent(lastSuccessOrder.licenseKey || '') + '&order=' + encodeURIComponent(lastSuccessOrder.orderId || '') + '#my-pro-hub',
        '------------------------------------------',
        'DIRECT LATEST DOWNLOADS:',
        'Windows Installer (.exe): https://surajgoswami.pro/api/download-software?app=hybrid-anime-pc-exe',
        'Windows Portable  (.zip): https://surajgoswami.pro/api/download-software?app=hybrid-anime-pc-zip',
        'Android App       (.apk): https://surajgoswami.pro/api/download-software?app=anime-buddy-apk',
        '==========================================',
      ].filter(Boolean).join('\n');
      const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Pro-Pass-${lastSuccessOrder.licenseKey || lastSuccessOrder.orderId}.txt`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 800);
    });
    document.getElementById('sgd-rzp-resend-btn').addEventListener('click', async () => {
      if (!lastSuccessOrder) return;
      const emInput = document.getElementById('sgd-rzp-resend-email');
      const msgEl = document.getElementById('sgd-rzp-resend-msg');
      const btn = document.getElementById('sgd-rzp-resend-btn');
      const email = String(emInput?.value || lastSuccessOrder.email || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msgEl.textContent = 'Enter a valid email address above.';
        msgEl.style.color = '#F87171';
        msgEl.style.display = 'block';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Sending...';
      const resp = await postJson('api/resend-license-email', '', {
        key: lastSuccessOrder.licenseKey || '',
        order_id: lastSuccessOrder.orderId || '',
        email,
      });
      btn.disabled = false;
      btn.textContent = '📧 Email Kit';
      msgEl.textContent = (resp && resp.msg) || 'Could not send email right now.';
      msgEl.style.color = resp && resp.email_sent ? '#10B981' : '#FBBF24';
      msgEl.style.display = 'block';
    });
  }

  function showModalAlert(msg, isError) {
    const el = document.getElementById('sgd-rzp-alert');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    el.style.background = isError ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)';
    el.style.border = isError ? '1px solid rgba(239,68,68,0.35)' : '1px solid rgba(245,158,11,0.35)';
    el.style.color = isError ? '#F87171' : '#FBBF24';
  }

  function clearModalAlert() {
    const el = document.getElementById('sgd-rzp-alert');
    if (el) el.style.display = 'none';
  }

  function syncModalUI() {
    const isBundle = Array.isArray(modalState.items) && modalState.items.length > 0;
    const lp = modalState.basePlan.toLowerCase();
    const isDigital = lp.includes('surajrank') || lp.includes('hybrid anime') || lp.includes('anime buddy') || lp.includes('pro key');
    const eligible = !isBundle && !isDigital && modalState.baseAmount >= 3000;
    if (!eligible) modalState.mode = 'full';

    const advAmt = Math.max(100, Math.round(modalState.baseAmount * 0.5));
    const preDiscount = (eligible && modalState.mode === 'advance') ? advAmt : modalState.baseAmount;
    modalState.preDiscountAmount = preDiscount;
    modalState.currentPlan = (eligible && modalState.mode === 'advance')
      ? modalState.basePlan + ' (50% Advance)'
      : modalState.basePlan;

    const pct = VALID_COUPONS[modalState.coupon] || 0;
    let disc = (pct > 0 && preDiscount >= 200) ? Math.round((preDiscount * pct) / 100) : 0;
    if (preDiscount - disc < 100 && preDiscount >= 100) disc = Math.max(0, preDiscount - 100);
    modalState.discount = disc;
    modalState.currentAmount = Math.max(0, preDiscount - disc);

    const splitEl = document.getElementById('sgd-rzp-split');
    if (splitEl) splitEl.style.display = eligible ? 'grid' : 'none';
    document.getElementById('sgd-rzp-full-lbl').textContent = '₹' + modalState.baseAmount.toLocaleString('en-IN');
    document.getElementById('sgd-rzp-adv-lbl').textContent = '₹' + advAmt.toLocaleString('en-IN');
    document.getElementById('sgd-rzp-mode-full').classList.toggle('active', modalState.mode !== 'advance');
    document.getElementById('sgd-rzp-mode-adv').classList.toggle('active', modalState.mode === 'advance');

    document.getElementById('sgd-rzp-title').textContent = modalState.basePlan;
    document.getElementById('sgd-rzp-sum-plan').textContent = modalState.currentPlan;
    document.getElementById('sgd-rzp-sum-note').textContent = disc > 0
      ? `Coupon ${modalState.coupon} applied (-₹${disc.toLocaleString('en-IN')} saved!)`
      : 'Instant WhatsApp Receipt Included';

    const amtStr = '₹' + modalState.currentAmount.toLocaleString('en-IN');
    document.getElementById('sgd-rzp-sum-amt').textContent = amtStr;
    document.getElementById('sgd-rzp-pay-upi').textContent = `⚡ Pay ${amtStr} via UPI (GPay / PhonePe — Auto-Verify)`;
    document.getElementById('sgd-rzp-pay-card').textContent = `🔒 Pay ${amtStr} via Card / NetBanking / Wallets`;

    const upiHref = `upi://pay?pa=${encodeURIComponent(MERCHANT_UPI)}&pn=${encodeURIComponent(MERCHANT_NAME)}&tn=${encodeURIComponent(modalState.currentPlan)}&am=${modalState.currentAmount}&cu=INR`;
    document.getElementById('sgd-rzp-upi-deep').href = upiHref;
    document.getElementById('sgd-rzp-upi-deep').textContent = `📲 Open UPI App Directly (${amtStr})`;

    const qs = new URLSearchParams({
      plan: modalState.basePlan,
      amount: String(modalState.baseAmount),
      mode: modalState.mode,
    });
    if (modalState.coupon) qs.set('coupon', modalState.coupon);
    if (modalState.note) qs.set('note', modalState.note);
    document.getElementById('sgd-rzp-fullpage-link').href = apiUrl('payment.html?' + qs.toString());
  }

  function stopPolling() {
    activeOrderId = '';
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    const p = document.getElementById('sgd-rzp-poll');
    if (p) p.classList.remove('show');
  }

  function saveProLicenseLocally(entry) {
    if (!entry || !entry.key) return;
    try {
      const raw = JSON.parse(localStorage.getItem('sgd_my_licenses_v1') || '[]');
      const list = Array.isArray(raw) ? raw.filter((x) => x && x.key !== entry.key) : [];
      list.unshift(entry);
      localStorage.setItem('sgd_my_licenses_v1', JSON.stringify(list.slice(0, 15)));
    } catch {}
  }

  function showSuccess(info) {
    if (completed) return;
    completed = true;
    stopPolling();
    const custEmail = String(info.email || document.getElementById('sgd-rzp-email')?.value.trim() || '').trim();
    lastSuccessOrder = {
      orderId: info.orderId || info.paymentId,
      paymentId: info.paymentId || info.orderId,
      product: info.product || modalState.currentPlan,
      items: info.items || modalState.items,
      subtotal: info.subtotal || modalState.preDiscountAmount,
      discount: info.discount != null ? info.discount : modalState.discount,
      coupon: info.coupon != null ? info.coupon : modalState.coupon,
      amount: info.amount || modalState.currentAmount,
      name: info.name || document.getElementById('sgd-rzp-name')?.value.trim() || 'Client',
      phone: info.phone || document.getElementById('sgd-rzp-phone')?.value.trim() || '',
      email: custEmail,
      note: document.getElementById('sgd-rzp-note')?.value.trim() || modalState.note || '',
      method: info.method || 'Razorpay / UPI',
      licenseKey: info.licenseKey || '',
      licensePlan: info.licensePlan || '',
      licenseExpiresAt: info.licenseExpiresAt || '',
      status: 'paid',
    };
    document.getElementById('sgd-rzp-form-view').style.display = 'none';
    document.getElementById('sgd-rzp-success-view').style.display = 'block';

    document.getElementById('sgd-rzp-succ-id').textContent = info.paymentId || info.orderId || '—';
    document.getElementById('sgd-rzp-succ-plan').textContent = info.product || modalState.currentPlan;
    document.getElementById('sgd-rzp-succ-amt').textContent = '₹' + Number(info.amount || modalState.currentAmount).toLocaleString('en-IN');

    const dlBtn = document.getElementById('sgd-rzp-dl-btn');
    const licBox = document.getElementById('sgd-rzp-lic-box');
    const licKeyEl = document.getElementById('sgd-rzp-lic-key');
    const licMetaEl = document.getElementById('sgd-rzp-lic-meta');
    const hubLinkEl = document.getElementById('sgd-rzp-hub-link');
    const resendEmailIn = document.getElementById('sgd-rzp-resend-email');
    const noteEl = document.getElementById('sgd-rzp-succ-note');

    if (licBox && licKeyEl) {
      if (info.licenseKey) {
        licKeyEl.textContent = info.licenseKey;
        licBox.style.display = 'block';
        saveProLicenseLocally({
          key: info.licenseKey,
          orderId: lastSuccessOrder.orderId,
          product: lastSuccessOrder.product,
          plan: info.licensePlan || '',
          expiresAt: info.licenseExpiresAt || '',
          email: custEmail,
          savedAt: new Date().toISOString(),
        });
        if (licMetaEl) {
          const expStr = info.licenseExpiresAt
            ? 'Valid until ' + new Date(info.licenseExpiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
            : 'Active Pro License';
          const emailNote = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(custEmail) && custEmail.toLowerCase() !== MERCHANT_EMAIL
            ? ' · Auto-email dispatched to ' + custEmail
            : ' · Saved in My Pro Hub';
          licMetaEl.textContent = expStr + emailNote;
        }
        if (hubLinkEl) {
          hubLinkEl.href = apiUrl(`software.html?key=${encodeURIComponent(info.licenseKey)}&order=${encodeURIComponent(lastSuccessOrder.orderId)}#my-pro-hub`);
        }
        if (resendEmailIn && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(custEmail) && custEmail.toLowerCase() !== MERCHANT_EMAIL) {
          resendEmailIn.value = custEmail;
        }
      } else {
        licBox.style.display = 'none';
      }
    }

    if (info.downloadToken) {
      dlBtn.href = apiUrl('api/download-theme?token=' + encodeURIComponent(info.downloadToken));
      dlBtn.style.display = 'flex';
      noteEl.textContent = 'Payment verified! Download SurajRank Pro ZIP below & send WhatsApp confirmation.';
    } else if (info.licenseKey) {
      dlBtn.style.display = 'none';
      noteEl.textContent = 'Everything is unlocked automatically! Download your app build below, copy your Pro Key, or open My Pro Hub anytime for future updates.';
    } else {
      dlBtn.style.display = 'none';
      noteEl.textContent = info.autoFetched
        ? 'UPI/Razorpay payment automatically verify ho gaya! Receipt download karein ya WhatsApp par send karein.'
        : 'Payment verified! Receipt download karein aur WhatsApp par slot confirm karein.';
    }

    const slip = info.whatsappText || [
      'NEW PAID ORDER — Suraj Goswami Digital',
      'Order / Ref ID: ' + (info.paymentId || info.orderId),
      'Service: ' + (info.product || modalState.currentPlan),
      info.licenseKey ? ('Pro License Key: ' + info.licenseKey) : '',
      lastSuccessOrder.coupon && lastSuccessOrder.discount > 0 ? (`Coupon (${lastSuccessOrder.coupon}): -₹${lastSuccessOrder.discount}`) : '',
      'Amount: ₹' + Number(info.amount || modalState.currentAmount).toLocaleString('en-IN'),
      'Client: ' + (info.name || ''),
      'WhatsApp: ' + (info.phone || ''),
    ].filter(Boolean).join('\n');
    const waHref = info.whatsappUrl || (`https://wa.me/${OWNER_PHONE}?text=${encodeURIComponent(slip)}`);
    const waBtn = document.getElementById('sgd-rzp-wa-btn');
    waBtn.href = waHref;

    if (!info.downloadToken && !info.licenseKey) {
      setTimeout(() => { try { waBtn.click(); } catch {} }, 1200);
    }
  }

  async function checkStatusNow(manual) {
    if (!activeOrderId || completed) return false;
    const q = encodeURIComponent(activeOrderId) + '&t=' + Date.now();
    const res = await getJson('api/order-status?order_id=' + q, 'assets/php/order-status.php?order_id=' + q);
    if (res && res.success && res.status === 'paid') {
      const cust = res.customer || {};
      showSuccess({
        paymentId: res.payment_id || res.utr || activeOrderId,
        orderId: activeOrderId,
        product: res.product || modalState.currentPlan,
        amount: res.amount || modalState.currentAmount,
        name: cust.name || document.getElementById('sgd-rzp-name').value.trim(),
        phone: cust.phone || document.getElementById('sgd-rzp-phone').value.trim(),
        email: cust.email || document.getElementById('sgd-rzp-email').value.trim(),
        downloadToken: res.download_token || null,
        licenseKey: res.license_key || null,
        licensePlan: res.license_plan || null,
        licenseExpiresAt: res.license_expires_at || null,
        whatsappUrl: res.whatsapp_url || '',
        whatsappText: res.whatsapp_text || '',
        autoFetched: Boolean(res.auto_fetched),
      });
      return true;
    }
    if (manual) {
      document.getElementById('sgd-rzp-poll-txt').textContent = '🔄 Checking... Payment done hote hi ye automatically fetch ho jayega.';
    }
    return false;
  }

  function startPolling(orderId) {
    activeOrderId = orderId;
    document.getElementById('sgd-rzp-poll').classList.add('show');
    if (pollTimer) clearInterval(pollTimer);
    let ticks = 0;
    pollTimer = setInterval(() => {
      ticks += 1;
      if (completed || ticks > 200) {
        stopPolling();
        return;
      }
      checkStatusNow(false);
    }, 2500);
  }

  window.addEventListener('focus', () => { if (activeOrderId && !completed) checkStatusNow(false); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && activeOrderId && !completed) checkStatusNow(false);
  });

  function trackUpiDeepIntent() {
    const name = document.getElementById('sgd-rzp-name').value.trim() || 'Direct UPI Client';
    const phone = document.getElementById('sgd-rzp-phone').value.trim();
    const email = document.getElementById('sgd-rzp-email').value.trim();
    const note = document.getElementById('sgd-rzp-note').value.trim() || modalState.currentPlan;
    postJson('api/upi-intent', 'assets/php/upi-intent.php', {
      order_id: activeOrderId.startsWith('upi_') ? activeOrderId : '',
      name, phone, email, note,
      product: modalState.currentPlan,
      amount: modalState.preDiscountAmount,
      coupon: modalState.coupon,
      items: modalState.items,
    }).then((res) => {
      if (res && res.success && res.order_id) startPolling(res.order_id);
    }).catch(() => {});
  }

  async function submitFallbackUpi() {
    clearModalAlert();
    const name = document.getElementById('sgd-rzp-name').value.trim();
    const phone = document.getElementById('sgd-rzp-phone').value.trim();
    const email = document.getElementById('sgd-rzp-email').value.trim();
    const note = document.getElementById('sgd-rzp-note').value.trim() || modalState.currentPlan;
    const utr = document.getElementById('sgd-rzp-utr').value.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');

    if (!name) { showModalAlert('Please enter your name.', true); return; }
    if (!phone || phone.replace(/\D/g, '').length < 10) { showModalAlert('Please enter valid 10-digit WhatsApp number.', true); return; }
    if (!utr || utr.length < 6) { showModalAlert('Enter valid 12-digit UPI UTR number.', true); return; }

    const btn = document.getElementById('sgd-rzp-utr-btn');
    btn.disabled = true;
    const data = await postJson('api/upi-submit', 'assets/php/upi-submit.php', {
      name, phone, email, note,
      product: modalState.currentPlan,
      amount: modalState.preDiscountAmount,
      coupon: modalState.coupon,
      items: modalState.items,
      utr,
    });
    btn.disabled = false;
    if (data && data.success) {
      showSuccess({
        paymentId: utr + ' (' + data.order_id + ')',
        orderId: data.order_id,
        product: modalState.currentPlan,
        amount: data.amount || modalState.currentAmount,
        discount: data.discount != null ? data.discount : modalState.discount,
        coupon: data.coupon || modalState.coupon,
        name, phone, email,
        method: 'Direct UPI',
        downloadToken: data.download_token || null,
        licenseKey: data.license_key || null,
        licensePlan: data.license_plan || null,
        licenseExpiresAt: data.license_expires_at || null,
        whatsappUrl: data.whatsapp_url || '',
        whatsappText: data.whatsapp_text || '',
      });
    } else if (data && data.unavailable) {
      const localOrderId = 'upi_' + Date.now().toString(36);
      showSuccess({
        paymentId: utr + ' (' + localOrderId + ')',
        orderId: localOrderId,
        product: modalState.currentPlan,
        amount: modalState.currentAmount,
        discount: modalState.discount,
        coupon: modalState.coupon,
        name, phone, email,
        method: 'Direct UPI (' + MERCHANT_UPI + ')',
      });
    } else {
      showModalAlert((data && data.msg) || 'Could not verify UTR. Please check details.', true);
    }
  }

  async function startRazorpay(channel) {
    clearModalAlert();
    const name = document.getElementById('sgd-rzp-name').value.trim();
    const phone = document.getElementById('sgd-rzp-phone').value.trim();
    const rawEmail = document.getElementById('sgd-rzp-email').value.trim();
    const customerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : '';
    const email = customerEmail || MERCHANT_EMAIL;
    const note = document.getElementById('sgd-rzp-note').value.trim() || modalState.currentPlan;

    if (!name) { showModalAlert('Please enter your full name.', true); document.getElementById('sgd-rzp-name').focus(); return; }
    if (!phone || phone.replace(/\D/g, '').length < 10) { showModalAlert('Please enter a valid 10-digit WhatsApp number.', true); document.getElementById('sgd-rzp-phone').focus(); return; }

    const upiBtn = document.getElementById('sgd-rzp-pay-upi');
    const cardBtn = document.getElementById('sgd-rzp-pay-card');
    upiBtn.disabled = true;
    cardBtn.disabled = true;
    (channel === 'upi' ? upiBtn : cardBtn).textContent = 'Opening Razorpay Checkout...';

    const restore = () => {
      upiBtn.disabled = false;
      cardBtn.disabled = false;
      syncModalUI();
    };

    const order = await postJson('api/create-order', 'assets/php/create-order.php', {
      amount: modalState.preDiscountAmount,
      product: modalState.currentPlan,
      coupon: modalState.coupon,
      items: modalState.items,
      name, phone, email: customerEmail, note,
    });

    if (!order || !order.success || !order.key_id) {
      restore();
      const fb = document.getElementById('sgd-rzp-fallback');
      if (fb) {
        fb.classList.add('show');
        try { fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch {}
      }
      showModalAlert((order && order.msg ? order.msg + ' — ' : '') + 'Pay instantly via Direct UPI below or open the full Payment Page.', false);
      return;
    }

    startPolling(order.order_id);
    const sdkReady = await ensureRazorpaySdk();
    if (!sdkReady) {
      restore();
      document.getElementById('sgd-rzp-fallback').classList.add('show');
      showModalAlert('Razorpay script blocked/offline. Use Direct UPI below.', true);
      return;
    }

    const opts = {
      key: order.key_id,
      order_id: order.order_id,
      name: MERCHANT_NAME,
      description: note,
      prefill: {
        name,
        email,
        contact: '91' + phone.replace(/^91/, '').replace(/\D/g, ''),
      },
      notes: { service: modalState.currentPlan, client_name: name, note },
      theme: { color: '#2563EB' },
      modal: {
        ondismiss: function () {
          restore();
          checkStatusNow(false);
        },
      },
      handler: async function (resp) {
        upiBtn.textContent = 'Verifying Payment...';
        cardBtn.textContent = 'Verifying Payment...';
        const verify = await postJson('api/verify-payment', 'assets/php/verify-payment.php', {
          razorpay_order_id: resp.razorpay_order_id,
          razorpay_payment_id: resp.razorpay_payment_id,
          razorpay_signature: resp.razorpay_signature,
        });
        if (verify && verify.success) {
          showSuccess({
            paymentId: resp.razorpay_payment_id,
            orderId: verify.order_id || resp.razorpay_order_id,
            product: verify.product || modalState.currentPlan,
            amount: verify.amount || modalState.currentAmount,
            name, phone, email: customerEmail,
            downloadToken: verify.download_token || null,
            licenseKey: verify.license_key || null,
            licensePlan: verify.license_plan || null,
            licenseExpiresAt: verify.license_expires_at || null,
            whatsappUrl: verify.whatsapp_url || '',
            whatsappText: verify.whatsapp_text || '',
          });
        } else {
          await checkStatusNow(false);
        }
      },
    };

    if (channel === 'upi') {
      opts.config = {
        display: {
          blocks: {
            upi: {
              name: 'Pay via UPI (GPay, PhonePe, Paytm, BHIM)',
              instruments: [{ method: 'upi' }],
            },
          },
          sequence: ['block.upi'],
          preferences: { show_default_blocks: true },
        },
      };
    }

    try {
      const rzp = new window.Razorpay(opts);
      rzp.on('payment.failed', (r) => {
        restore();
        document.getElementById('sgd-rzp-fallback').classList.add('show');
        showModalAlert('Payment failed: ' + ((r.error && r.error.description) || 'Try again or use Direct UPI below.'), true);
      });
      rzp.open();
    } catch (e) {
      restore();
      showModalAlert('Checkout error: ' + e.message, true);
    }
  }

  function closeModal() {
    const ov = document.getElementById('sgd-rzp-overlay');
    if (ov) ov.classList.remove('open');
  }

  function openCheckout(opts) {
    buildModalDom();
    completed = false;
    stopPolling();
    clearModalAlert();
    document.getElementById('sgd-rzp-form-view').style.display = 'block';
    document.getElementById('sgd-rzp-success-view').style.display = 'none';
    document.getElementById('sgd-rzp-fallback').classList.remove('show');

    const cfg = opts || {};
    const hasExplicit = Number(cfg.amount) > 0;
    document.getElementById('sgd-rzp-plan-wrap').style.display = hasExplicit ? 'none' : 'block';

    modalState.basePlan = cfg.plan || 'Professional Website';
    modalState.baseAmount = Number(cfg.amount) > 0 ? Math.round(Number(cfg.amount)) : 14999;
    modalState.mode = cfg.mode === 'advance' ? 'advance' : 'full';
    modalState.note = cfg.note || '';
    modalState.items = Array.isArray(cfg.items) ? cfg.items : [];
    let storedCoupon = '';
    try { storedCoupon = String(localStorage.getItem(COUPON_STORAGE_KEY) || '').toUpperCase(); } catch {}
    const reqCoupon = String(cfg.coupon || storedCoupon || '').toUpperCase();
    modalState.coupon = VALID_COUPONS[reqCoupon] ? reqCoupon : '';

    const couponIn = document.getElementById('sgd-rzp-coupon-in');
    const couponMsg = document.getElementById('sgd-rzp-coupon-msg');
    if (couponIn) couponIn.value = modalState.coupon;
    if (couponMsg) {
      if (modalState.coupon) {
        couponMsg.textContent = `✅ ${modalState.coupon} applied (${VALID_COUPONS[modalState.coupon]}% OFF)!`;
        couponMsg.style.color = '#10B981';
        couponMsg.style.display = 'block';
      } else {
        couponMsg.style.display = 'none';
      }
    }

    if (cfg.name) document.getElementById('sgd-rzp-name').value = cfg.name;
    if (cfg.phone) document.getElementById('sgd-rzp-phone').value = cfg.phone;
    if (cfg.email) document.getElementById('sgd-rzp-email').value = cfg.email;
    if (cfg.note) document.getElementById('sgd-rzp-note').value = cfg.note;

    syncModalUI();
    document.getElementById('sgd-rzp-overlay').classList.add('open');
    loadConfig();
    ensureRazorpaySdk();
  }

  function syncCouponExternal() {
    let stored = '';
    try { stored = String(localStorage.getItem(COUPON_STORAGE_KEY) || '').toUpperCase(); } catch {}
    modalState.coupon = VALID_COUPONS[stored] ? stored : '';
    const couponIn = document.getElementById('sgd-rzp-coupon-in');
    if (couponIn) couponIn.value = modalState.coupon;
    syncModalUI();
  }

  window.SGDCheckout = { open: openCheckout, close: closeModal, syncCoupon: syncCouponExternal };

  // Global live click interception across all site pages
  document.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

    const customBtn = e.target.closest('[data-rzp-pay]');
    if (customBtn) {
      e.preventDefault();
      openCheckout({
        plan: customBtn.dataset.plan || customBtn.dataset.name || 'Website Package',
        amount: parseInt(customBtn.dataset.amount || '0', 10) || 0,
        mode: customBtn.dataset.mode || 'full',
        note: customBtn.dataset.note || '',
      });
      return;
    }

    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (!/(?:^|\/)payment\.html\?/i.test(href)) return;

    try {
      const parsed = new URL(link.href, window.location.href);
      const amt = parseInt(parsed.searchParams.get('amount') || '0', 10);
      const plan = (parsed.searchParams.get('plan') || parsed.searchParams.get('product') || '').replace(/\\ /g, ' ').trim();
      const mode = (parsed.searchParams.get('mode') || 'full').trim().toLowerCase();
      const note = (parsed.searchParams.get('note') || '').trim();
      const name = (parsed.searchParams.get('name') || '').trim();
      const phone = (parsed.searchParams.get('phone') || '').trim();
      const email = (parsed.searchParams.get('email') || '').trim();
      if (amt > 0 || plan) {
        e.preventDefault();
        openCheckout({
          plan: plan || 'Website Package',
          amount: amt > 0 ? amt : 14999,
          mode: mode === 'advance' ? 'advance' : 'full',
          note, name, phone, email,
        });
      }
    } catch {
      // allow normal navigation on parse error
    }
  });
})();
