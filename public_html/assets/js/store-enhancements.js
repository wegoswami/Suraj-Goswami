/* ============================================================
   SURAJ GOSWAMI DIGITAL — PROMO BAR, BUNDLE CART & TRACK ORDER
   Purely additive layer — preserves existing layout & checkout.
   ============================================================ */
(function () {
  if (window.__SGD_STORE_ENHANCEMENTS) return;
  window.__SGD_STORE_ENHANCEMENTS = true;

  const isAdminPage = /(?:^|\/)admin(?:\.html)?$/i.test(window.location.pathname);
  if (isAdminPage) return;

  const basePrefix = window.location.pathname.includes('/blogs/') ? '../' : '';
  const apiUrl = (p) => basePrefix + p.replace(/^\/+/, '');
  const CART_KEY = 'sgd_cart_v1';
  const COUPON_KEY = 'sgd_coupon_v1';
  const PROMO_DISMISS_KEY = 'sgd_promo_dismissed_v1';

  const CATALOG = [
    { id: 'starter', name: 'Starter Website (5 Pages)', price: 7999 },
    { id: 'professional', name: 'Professional Website (WordPress + SEO)', price: 14999 },
    { id: 'business', name: 'Business & E-Commerce Website', price: 29999 },
    { id: 'seo-starter', name: 'SEO Starter (1 Month)', price: 5999 },
    { id: 'seo-growth', name: 'SEO Growth (1 Month)', price: 11999 },
    { id: 'gbp-local', name: 'Local SEO & Google Maps Setup', price: 5999 },
    { id: 'ready-made', name: '24h Ready-Made Website', price: 4999 },
    { id: 'surajrank', name: 'SurajRank Pro WordPress Theme', price: 1999 },
    { id: 'anime-pc-mo', name: 'Hybrid Anime AI (PC) — Monthly Pro Key', price: 149 },
    { id: 'anime-pc-yr', name: 'Hybrid Anime AI (PC) — Yearly Pro Key', price: 999 },
    { id: 'anime-and-mo', name: 'Anime Buddy (Android) — Monthly Pro Key', price: 149 },
    { id: 'anime-and-yr', name: 'Anime Buddy (Android) — Yearly Pro Key', price: 999 },
  ];

  const VALID_COUPONS = {
    FIRST10: 10,
    WELCOME10: 10,
  };

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch {}
    syncCounts();
  }

  function getCoupon() {
    try {
      const c = String(localStorage.getItem(COUPON_KEY) || '').trim().toUpperCase();
      return VALID_COUPONS[c] ? c : '';
    } catch {
      return '';
    }
  }

  function setCoupon(code) {
    const clean = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) {
      try { localStorage.removeItem(COUPON_KEY); } catch {}
      window.dispatchEvent(new CustomEvent('sgd:coupon-changed', { detail: { code: '' } }));
      return { ok: true, code: '' };
    }
    if (!VALID_COUPONS[clean]) {
      return { ok: false, msg: 'Invalid coupon. Use FIRST10 for 10% OFF.' };
    }
    try { localStorage.setItem(COUPON_KEY, clean); } catch {}
    window.dispatchEvent(new CustomEvent('sgd:coupon-changed', { detail: { code: clean } }));
    return { ok: true, code: clean };
  }

  function computeTotals(items, coupon) {
    const subtotal = items.reduce((s, it) => s + ((Number(it.price) || 0) * (parseInt(it.qty, 10) || 1)), 0);
    const pct = VALID_COUPONS[coupon] || 0;
    let discount = pct > 0 && subtotal >= 200 ? Math.round((subtotal * pct) / 100) : 0;
    if (subtotal - discount < 100 && subtotal >= 100) discount = Math.max(0, subtotal - 100);
    return { subtotal, discount, total: Math.max(0, subtotal - discount), coupon: pct > 0 ? coupon : '' };
  }

  function injectStyles() {
    if (document.getElementById('sgd-store-styles')) return;
    const s = document.createElement('style');
    s.id = 'sgd-store-styles';
    s.textContent = `
      .sgd-promo-bar{background:linear-gradient(90deg,#1E3A8A,#2563EB,#0284C7);color:#fff;font-size:0.8rem;padding:7px 16px;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;position:relative;z-index:1005;border-bottom:1px solid rgba(255,255,255,0.14);max-width:100%;}
      .sgd-promo-bar strong{font-family:var(--font-mono,monospace);background:rgba(255,255,255,0.16);padding:2px 7px;border-radius:4px;letter-spacing:0.04em;}
      .sgd-promo-btn{background:#fff;color:#1D4ED8;font-weight:700;font-size:0.74rem;padding:4px 10px;border-radius:6px;border:none;cursor:pointer;font-family:inherit;white-space:nowrap;}
      .sgd-promo-btn:hover{opacity:0.92;}
      .sgd-util-btn{background:rgba(15,23,42,0.34);color:#fff;font-weight:600;font-size:0.74rem;padding:4px 10px;border-radius:6px;border:1px solid rgba(255,255,255,0.28);cursor:pointer;font-family:inherit;white-space:nowrap;}
      .sgd-util-btn:hover{background:rgba(15,23,42,0.56);}
      .sgd-promo-close{background:transparent;border:none;color:rgba(255,255,255,0.82);cursor:pointer;font-size:0.9rem;padding:2px 6px;line-height:1;}
      .sgd-drawer-overlay,.sgd-track-overlay{position:fixed;inset:0;z-index:9992;background:rgba(5,10,20,0.75);backdrop-filter:blur(5px);display:none;}
      .sgd-drawer-overlay.open{display:flex;justify-content:flex-end;}
      .sgd-track-overlay.open{display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;}
      .sgd-cart-drawer{width:100%;max-width:430px;height:100%;background:var(--surface,#11192B);color:var(--text,#F8FAFC);border-left:1px solid var(--border,rgba(148,163,184,0.2));display:flex;flex-direction:column;box-shadow:-12px 0 40px rgba(0,0,0,0.45);}
      .sgd-drawer-head,.sgd-track-head{padding:16px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--bg-2,#0B1120);}
      .sgd-drawer-head h3,.sgd-track-head h3{font-family:var(--font-display,sans-serif);font-size:1.12rem;font-weight:800;margin:0;}
      .sgd-close-x{width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer;font-size:0.95rem;display:flex;align-items:center;justify-content:center;}
      .sgd-drawer-body{flex:1;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column;gap:12px;}
      .sgd-drawer-foot{padding:16px 20px;border-top:1px solid var(--border);background:var(--bg-2,#0B1120);}
      .sgd-cart-item{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border-radius:10px;background:var(--bg-2,#0B1120);border:1px solid var(--border);}
      .sgd-qty-box{display:inline-flex;align-items:center;gap:6px;background:var(--surface);border:1px solid var(--border);border-radius:7px;padding:2px 6px;}
      .sgd-qty-box button{background:transparent;color:var(--text);border:none;font-weight:700;cursor:pointer;padding:2px 5px;}
      .sgd-catalog-chip{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:9px;background:var(--bg-2,#0B1120);border:1px solid var(--border);font-size:0.8rem;}
      .sgd-track-modal{width:100%;max-width:580px;max-height:90vh;background:var(--surface,#11192B);color:var(--text,#F8FAFC);border:1px solid var(--border);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 64px rgba(0,0,0,0.55);}
      .sgd-track-body{padding:18px 20px;overflow-y:auto;flex:1;}
      .sgd-track-form{display:flex;gap:8px;margin-bottom:14px;}
      .sgd-track-form input{flex:1;min-width:0;padding:10px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-2,#0B1120);color:var(--text);font-size:0.88rem;font-family:inherit;}
      .sgd-order-card{background:var(--bg-2,#0B1120);border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:12px;}
      .sgd-status-pill{display:inline-block;font-size:0.7rem;font-weight:700;padding:3px 9px;border-radius:99px;text-transform:uppercase;letter-spacing:0.05em;}
      .sgd-st-paid{background:rgba(16,185,129,0.14);color:#10B981;border:1px solid rgba(16,185,129,0.35);}
      .sgd-st-wait{background:rgba(245,158,11,0.14);color:#F59E0B;border:1px solid rgba(245,158,11,0.35);}
      .sgd-order-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;}
      @media (max-width:600px){
        .sgd-promo-bar{padding:6px 10px;font-size:0.74rem;gap:6px;}
        .sgd-track-form{flex-direction:column;}
      }
    `;
    document.head.appendChild(s);
  }

  function buildPromoBar() {
    if (document.getElementById('sgd-promo-bar')) return;
    const dismissed = sessionStorage.getItem(PROMO_DISMISS_KEY) === '1';
    const bar = document.createElement('div');
    bar.id = 'sgd-promo-bar';
    bar.className = 'sgd-promo-bar';
    if (dismissed) bar.style.display = 'none';

    const coupon = getCoupon();
    bar.innerHTML = `
      <span>🎉 Limited Offer: <strong>FIRST10</strong> se 10% Instant Discount paayein</span>
      <button type="button" class="sgd-promo-btn" id="sgd-bar-apply">${coupon === 'FIRST10' ? '✅ FIRST10 Applied' : 'Apply FIRST10'}</button>
      <button type="button" class="sgd-util-btn" id="sgd-bar-track">📦 Track Order</button>
      <button type="button" class="sgd-util-btn" id="sgd-bar-cart">🛒 Bundle Cart (<span id="sgd-cart-count">0</span>)</button>
      <button type="button" class="sgd-promo-close" id="sgd-bar-close" aria-label="Hide offer bar">✕</button>
    `;

    const header = document.querySelector('header');
    if (header && header.parentNode) {
      header.parentNode.insertBefore(bar, header);
    } else {
      document.body.insertBefore(bar, document.body.firstChild);
    }

    document.getElementById('sgd-bar-apply').addEventListener('click', () => {
      setCoupon('FIRST10');
      syncCounts();
      const btn = document.getElementById('sgd-bar-apply');
      if (btn) btn.textContent = '✅ FIRST10 Applied (10% OFF)';
      if (window.SGDCheckout && typeof window.SGDCheckout.syncCoupon === 'function') {
        window.SGDCheckout.syncCoupon();
      }
    });
    document.getElementById('sgd-bar-track').addEventListener('click', () => openTrackOrder());
    document.getElementById('sgd-bar-cart').addEventListener('click', () => openCart());
    document.getElementById('sgd-bar-close').addEventListener('click', () => {
      sessionStorage.setItem(PROMO_DISMISS_KEY, '1');
      bar.style.display = 'none';
    });
  }

  function buildCartModal() {
    if (document.getElementById('sgd-cart-overlay')) return;
    const ov = document.createElement('div');
    ov.id = 'sgd-cart-overlay';
    ov.className = 'sgd-drawer-overlay';
    ov.innerHTML = `
      <div class="sgd-cart-drawer" role="dialog" aria-modal="true" aria-label="Service Bundle Cart">
        <div class="sgd-drawer-head">
          <h3>🛒 Service Bundle Cart</h3>
          <button type="button" class="sgd-close-x" id="sgd-cart-close" aria-label="Close">✕</button>
        </div>
        <div class="sgd-drawer-body">
          <div id="sgd-cart-items-wrap"></div>
          <div style="margin-top:8px;">
            <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin-bottom:8px;">Add Package to Bundle</div>
            <div id="sgd-cart-catalog" style="display:flex;flex-direction:column;gap:6px;"></div>
          </div>
        </div>
        <div class="sgd-drawer-foot">
          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <input type="text" id="sgd-cart-coupon-in" placeholder="Coupon code (FIRST10)" style="flex:1;padding:8px 10px;border-radius:7px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:0.82rem;text-transform:uppercase;">
            <button type="button" id="sgd-cart-coupon-btn" class="btn btn-sm btn-outline">Apply</button>
          </div>
          <div id="sgd-cart-coupon-msg" style="font-size:0.75rem;margin-bottom:8px;display:none;"></div>
          <div id="sgd-cart-summary" style="font-size:0.84rem;margin-bottom:10px;"></div>
          <button type="button" id="sgd-cart-checkout" class="btn btn-primary" style="width:100%;justify-content:center;">⚡ Checkout Bundle (Razorpay / UPI)</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    ov.addEventListener('click', (e) => { if (e.target === ov) closeCart(); });
    document.getElementById('sgd-cart-close').addEventListener('click', closeCart);
    document.getElementById('sgd-cart-coupon-btn').addEventListener('click', () => {
      const code = document.getElementById('sgd-cart-coupon-in').value.trim();
      const msg = document.getElementById('sgd-cart-coupon-msg');
      const res = setCoupon(code);
      if (!res.ok) {
        msg.textContent = res.msg;
        msg.style.color = '#F87171';
        msg.style.display = 'block';
      } else {
        msg.textContent = res.code ? `✅ ${res.code} applied (10% OFF)!` : 'Coupon removed.';
        msg.style.color = '#10B981';
        msg.style.display = 'block';
      }
      renderCart();
      syncCounts();
    });
    document.getElementById('sgd-cart-checkout').addEventListener('click', checkoutCart);
  }

  function renderCart() {
    const items = loadCart();
    const coupon = getCoupon();
    const wrap = document.getElementById('sgd-cart-items-wrap');
    const catWrap = document.getElementById('sgd-cart-catalog');
    const sumWrap = document.getElementById('sgd-cart-summary');
    const couponIn = document.getElementById('sgd-cart-coupon-in');
    const checkoutBtn = document.getElementById('sgd-cart-checkout');
    if (!wrap) return;

    if (couponIn && coupon) couponIn.value = coupon;

    if (!items.length) {
      wrap.innerHTML = `<div style="text-align:center;padding:18px;border:1px dashed var(--border);border-radius:10px;color:var(--text-muted);font-size:0.84rem;">Cart khaali hai — neeche se koi bhi service add karein ya single package direct pay karein.</div>`;
    } else {
      wrap.innerHTML = items.map((it, idx) => `
        <div class="sgd-cart-item">
          <div style="min-width:0;flex:1;">
            <div style="font-size:0.84rem;font-weight:700;">${esc(it.name)}</div>
            <div style="font-size:0.75rem;color:var(--accent);font-family:var(--font-mono);">₹${Number(it.price).toLocaleString('en-IN')} each</div>
          </div>
          <div class="sgd-qty-box">
            <button type="button" data-cart-act="dec" data-idx="${idx}">−</button>
            <span style="font-size:0.8rem;font-weight:700;">${parseInt(it.qty, 10) || 1}</span>
            <button type="button" data-cart-act="inc" data-idx="${idx}">+</button>
          </div>
          <button type="button" data-cart-act="del" data-idx="${idx}" style="background:transparent;border:none;color:#F87171;cursor:pointer;font-size:0.9rem;">🗑️</button>
        </div>
      `).join('');

      wrap.querySelectorAll('[data-cart-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = parseInt(btn.dataset.idx, 10);
          const act = btn.dataset.cartAct;
          const list = loadCart();
          if (!list[i]) return;
          if (act === 'inc') list[i].qty = Math.min(20, (parseInt(list[i].qty, 10) || 1) + 1);
          else if (act === 'dec') {
            list[i].qty = (parseInt(list[i].qty, 10) || 1) - 1;
            if (list[i].qty <= 0) list.splice(i, 1);
          } else if (act === 'del') {
            list.splice(i, 1);
          }
          saveCart(list);
          renderCart();
        });
      });
    }

    if (catWrap) {
      catWrap.innerHTML = CATALOG.map((pkg) => `
        <div class="sgd-catalog-chip">
          <div style="min-width:0;flex:1;"><strong>${esc(pkg.name)}</strong><div style="color:var(--accent);font-size:0.73rem;">₹${pkg.price.toLocaleString('en-IN')}</div></div>
          <button type="button" data-add-pkg="${esc(pkg.id)}" class="btn btn-sm btn-outline" style="padding:5px 10px;font-size:0.74rem;">+ Add</button>
        </div>
      `).join('');
      catWrap.querySelectorAll('[data-add-pkg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pkg = CATALOG.find((c) => c.id === btn.dataset.addPkg);
          if (pkg) addToCart(pkg);
        });
      });
    }

    const totals = computeTotals(items, coupon);
    if (sumWrap) {
      sumWrap.innerHTML = `
        <div style="display:flex;justify-content:space-between;color:var(--text-muted);"><span>Subtotal</span><span>₹${totals.subtotal.toLocaleString('en-IN')}</span></div>
        ${totals.discount > 0 ? `<div style="display:flex;justify-content:space-between;color:#10B981;"><span>Coupon (${esc(totals.coupon)})</span><span>-₹${totals.discount.toLocaleString('en-IN')}</span></div>` : ''}
        <div style="display:flex;justify-content:space-between;font-weight:800;font-size:1rem;margin-top:4px;padding-top:6px;border-top:1px solid var(--border);"><span>Total Payable</span><span style="color:var(--accent);">₹${totals.total.toLocaleString('en-IN')}</span></div>
      `;
    }
    if (checkoutBtn) {
      checkoutBtn.disabled = items.length === 0;
    }
  }

  function addToCart(pkg) {
    if (!pkg || !pkg.name || !(Number(pkg.price) > 0)) return;
    const list = loadCart();
    const existing = list.find((it) => it.name === pkg.name && Number(it.price) === Number(pkg.price));
    if (existing) {
      existing.qty = Math.min(20, (parseInt(existing.qty, 10) || 1) + 1);
    } else {
      list.push({ name: pkg.name, price: Math.round(Number(pkg.price)), qty: 1 });
    }
    saveCart(list);
    renderCart();
  }

  function checkoutCart() {
    const items = loadCart();
    if (!items.length) return;
    const coupon = getCoupon();
    const totals = computeTotals(items, coupon);
    const label = items.length === 1
      ? items[0].name
      : `${items[0].name} + ${items.length - 1} more`;

    closeCart();
    if (window.SGDCheckout && typeof window.SGDCheckout.open === 'function') {
      window.SGDCheckout.open({
        plan: label,
        amount: totals.subtotal,
        items,
        coupon: totals.coupon,
        mode: 'full',
      });
    } else {
      const qs = new URLSearchParams({
        plan: label,
        amount: String(totals.subtotal),
      });
      if (totals.coupon) qs.set('coupon', totals.coupon);
      window.location.href = apiUrl('payment.html?' + qs.toString());
    }
  }

  function buildTrackModal() {
    if (document.getElementById('sgd-track-overlay')) return;
    const ov = document.createElement('div');
    ov.id = 'sgd-track-overlay';
    ov.className = 'sgd-track-overlay';
    ov.innerHTML = `
      <div class="sgd-track-modal" role="dialog" aria-modal="true" aria-label="Track Your Order">
        <div class="sgd-track-head">
          <h3>📦 Track Order &amp; Download Receipt</h3>
          <button type="button" class="sgd-close-x" id="sgd-track-close" aria-label="Close">✕</button>
        </div>
        <div class="sgd-track-body">
          <p style="font-size:0.83rem;color:var(--text-muted);margin-bottom:10px;">Apna Email, Pro Key (<code>EV-...</code>), 10-digit WhatsApp number ya Order ID (<code>order_...</code> / <code>upi_...</code>) enter karein:</p>
          <form class="sgd-track-form" id="sgd-track-form">
            <input type="text" id="sgd-track-input" placeholder="e.g. you@email.com, EV-..., 9876543210, order_..." required>
            <button type="submit" class="btn btn-primary btn-sm" id="sgd-track-btn">🔍 Search</button>
          </form>
          <div id="sgd-track-results"></div>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    ov.addEventListener('click', (e) => { if (e.target === ov) closeTrackOrder(); });
    document.getElementById('sgd-track-close').addEventListener('click', closeTrackOrder);
    document.getElementById('sgd-track-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = document.getElementById('sgd-track-input').value.trim();
      await lookupOrders(q);
    });
  }

  async function lookupOrders(q) {
    const out = document.getElementById('sgd-track-results');
    const btn = document.getElementById('sgd-track-btn');
    if (!out || !q) return;
    btn.disabled = true;
    out.innerHTML = '<div style="padding:14px;text-align:center;color:var(--text-muted);font-size:0.84rem;">⏳ Searching live order status...</div>';

    let data = null;
    for (const u of [apiUrl('api/order-lookup?q=' + encodeURIComponent(q) + '&t=' + Date.now()), apiUrl('assets/php/order-lookup.php?q=' + encodeURIComponent(q) + '&t=' + Date.now())]) {
      try {
        const res = await fetch(u, { cache: 'no-store' });
        const raw = await res.text();
        if (!raw || !raw.trim().startsWith('{')) continue;
        data = JSON.parse(raw);
        if (data && typeof data.success === 'boolean') break;
      } catch {}
    }
    btn.disabled = false;

    if (!data || !data.success) {
      out.innerHTML = `<div style="padding:14px;border-radius:10px;background:rgba(239,68,68,0.12);color:#F87171;font-size:0.83rem;">${esc((data && data.msg) || 'Could not look up orders right now.')}</div>`;
      return;
    }

    const list = Array.isArray(data.orders) ? data.orders : [];
    if (!list.length) {
      out.innerHTML = `<div style="padding:18px;text-align:center;border:1px dashed var(--border);border-radius:10px;color:var(--text-muted);font-size:0.84rem;">Is Order ID ya Mobile Number se koi order nahi mila. Madad ke liye WhatsApp karein: <a href="https://wa.me/917289056643" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">+91 72890 56643</a></div>`;
      return;
    }

    out.innerHTML = '';
    list.forEach((o) => {
      const isPaid = o.status === 'paid';
      const card = document.createElement('div');
      card.className = 'sgd-order-card';
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
          <div>
            <div style="font-size:0.9rem;font-weight:700;">${esc(o.product)}</div>
            <div style="font-size:0.74rem;color:var(--text-muted);font-family:var(--font-mono);">ID: ${esc(o.order_id)}${o.payment_id ? ' · Pay: ' + esc(o.payment_id) : ''}${o.utr ? ' · UTR: ' + esc(o.utr) : ''}</div>
          </div>
          <span class="sgd-status-pill ${isPaid ? 'sgd-st-paid' : 'sgd-st-wait'}">${esc(String(o.status || '').replace(/_/g, ' '))}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:0.82rem;color:var(--text-muted);">
          <span>${esc(o.created || '')}${o.coupon ? ' · Coupon: ' + esc(o.coupon) : ''}</span>
          <strong style="color:var(--accent);font-size:0.98rem;">₹${Number(o.amount || 0).toLocaleString('en-IN')}</strong>
        </div>
        ${o.license_key ? `<div style="margin-top:8px;padding:8px 10px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.35);border-radius:8px;font-size:0.8rem;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><span>🔑 Pro Key: <strong style="font-family:var(--font-mono,monospace);color:var(--text);">${esc(o.license_key)}</strong></span></div>` : ''}
        <div class="sgd-order-actions"></div>
      `;

      const actBox = card.querySelector('.sgd-order-actions');
      if (window.SGDReceipts) {
        const bPdf = document.createElement('button');
        bPdf.type = 'button';
        bPdf.className = 'btn btn-sm btn-outline';
        bPdf.textContent = '🖨️ Print / PDF Receipt';
        bPdf.addEventListener('click', () => window.SGDReceipts.printReceipt(o));
        actBox.appendChild(bPdf);

        const bTxt = document.createElement('button');
        bTxt.type = 'button';
        bTxt.className = 'btn btn-sm btn-outline';
        bTxt.textContent = '📄 .TXT';
        bTxt.addEventListener('click', () => window.SGDReceipts.downloadTextReceipt(o));
        actBox.appendChild(bTxt);
      }

      if (o.license_key) {
        const bLic = document.createElement('button');
        bLic.type = 'button';
        bLic.className = 'btn btn-sm btn-primary';
        bLic.textContent = '🔑 Copy Pro Key';
        bLic.addEventListener('click', () => {
          navigator.clipboard.writeText(o.license_key).then(() => {
            bLic.textContent = '✅ Key Copied!';
            setTimeout(() => { bLic.textContent = '🔑 Copy Pro Key'; }, 2000);
          }).catch(() => {});
        });
        actBox.appendChild(bLic);

        const bHub = document.createElement('a');
        bHub.href = apiUrl(`software.html?key=${encodeURIComponent(o.license_key)}&order=${encodeURIComponent(o.order_id)}#my-pro-hub`);
        bHub.className = 'btn btn-sm btn-outline';
        bHub.textContent = '🚀 Pro Hub & Updates';
        actBox.appendChild(bHub);
      }

      if (o.download_token) {
        const dl = document.createElement('a');
        dl.href = apiUrl('api/download-theme?token=' + encodeURIComponent(o.download_token));
        dl.target = '_blank';
        dl.className = 'btn btn-sm btn-primary';
        dl.textContent = '⬇️ Download ZIP';
        actBox.appendChild(dl);
      }

      if (o.whatsapp_url) {
        const wa = document.createElement('a');
        wa.href = o.whatsapp_url;
        wa.target = '_blank';
        wa.rel = 'noopener noreferrer';
        wa.className = 'btn btn-sm btn-wa';
        wa.textContent = '📲 WhatsApp';
        actBox.appendChild(wa);
      }
      out.appendChild(card);
    });
  }

  function syncCounts() {
    const items = loadCart();
    const count = items.reduce((s, it) => s + (parseInt(it.qty, 10) || 1), 0);
    const badge = document.getElementById('sgd-cart-count');
    if (badge) badge.textContent = String(count);
    const applyBtn = document.getElementById('sgd-bar-apply');
    if (applyBtn) {
      applyBtn.textContent = getCoupon() ? `✅ ${getCoupon()} Applied (10% OFF)` : 'Apply FIRST10';
    }
  }

  function openCart() {
    buildCartModal();
    renderCart();
    document.getElementById('sgd-cart-overlay').classList.add('open');
  }

  function closeCart() {
    const el = document.getElementById('sgd-cart-overlay');
    if (el) el.classList.remove('open');
  }

  function openTrackOrder(prefillQuery) {
    buildTrackModal();
    document.getElementById('sgd-track-overlay').classList.add('open');
    const inp = document.getElementById('sgd-track-input');
    if (prefillQuery && inp) {
      inp.value = prefillQuery;
      lookupOrders(prefillQuery);
    } else if (inp) {
      inp.focus();
    }
  }

  function closeTrackOrder() {
    const el = document.getElementById('sgd-track-overlay');
    if (el) el.classList.remove('open');
  }

  window.SGDStore = {
    openCart,
    closeCart,
    addToCart,
    openTrackOrder,
    closeTrackOrder,
    getCoupon,
    setCoupon,
  };

  function init() {
    injectStyles();
    buildPromoBar();
    syncCounts();

    document.addEventListener('click', (e) => {
      const addEl = e.target.closest('[data-add-cart]');
      if (addEl) {
        e.preventDefault();
        addToCart({
          name: addEl.dataset.plan || addEl.dataset.name || 'Service Package',
          price: parseInt(addEl.dataset.price || addEl.dataset.amount || '0', 10) || 0,
        });
        openCart();
        return;
      }
      const trackEl = e.target.closest('[data-track-order]');
      if (trackEl) {
        e.preventDefault();
        openTrackOrder(trackEl.dataset.query || '');
      }
    });

    if (window.location.hash === '#track-order' || new URLSearchParams(window.location.search).get('track') === '1') {
      openTrackOrder();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
