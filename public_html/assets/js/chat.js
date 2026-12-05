/* ============================================================
   SURAJ GOSWAMI DIGITAL — CUSTOM PURPLE CHAT ASSISTANT
   Self-hosted | Zero external chat dependencies | Lead + WhatsApp handoff
   ============================================================ */
(function () {
  'use strict';

  if (document.getElementById('sgd-chat-btn')) return;

  const isSubPage = window.location.pathname.includes('/blogs/');
  const prefix = isSubPage ? '../' : '';
  const WA_NUM = '917289056643';

  const style = document.createElement('style');
  style.textContent = `
    #sgd-chat-btn {
      position: fixed;
      bottom: 22px;
      right: 22px;
      z-index: 999;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #2563EB, #7C3AED);
      color: #fff;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.45rem;
      box-shadow: 0 8px 28px rgba(124, 58, 237, 0.45);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #sgd-chat-btn:hover {
      transform: scale(1.06);
      box-shadow: 0 10px 32px rgba(124, 58, 237, 0.6);
    }
    #sgd-chat-badge {
      position: absolute;
      top: -3px;
      right: -3px;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      border-radius: 99px;
      background: #EF4444;
      color: #fff;
      font-size: 0.72rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #070B14;
      font-family: inherit;
    }
    #sgd-chat-box {
      position: fixed;
      bottom: 88px;
      right: 22px;
      z-index: 1001;
      width: 360px;
      max-width: calc(100vw - 24px);
      max-height: min(520px, calc(100vh - 110px));
      background: var(--surface, #11192B);
      color: var(--text, #F8FAFC);
      border: 1px solid var(--border, rgba(148,163,184,0.18));
      border-radius: 18px;
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.48);
      display: none;
      flex-direction: column;
      overflow: hidden;
      font-family: var(--font-body, sans-serif);
    }
    #sgd-chat-box.open {
      display: flex;
      animation: sgdChatIn 0.2s ease;
    }
    @keyframes sgdChatIn {
      from { opacity: 0; transform: translateY(12px) scale(0.97); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .sgd-chat-head {
      background: linear-gradient(135deg, #2563EB, #7C3AED);
      color: #fff;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .sgd-chat-title {
      font-weight: 700;
      font-size: 0.95rem;
      line-height: 1.2;
    }
    .sgd-chat-sub {
      font-size: 0.74rem;
      opacity: 0.88;
      margin-top: 2px;
    }
    .sgd-chat-close {
      background: rgba(255, 255, 255, 0.16);
      color: #fff;
      border: none;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 0.9rem;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .sgd-chat-body {
      padding: 14px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
      background: var(--bg-2, #0B1120);
    }
    .sgd-msg {
      max-width: 88%;
      padding: 10px 13px;
      border-radius: 14px;
      font-size: 0.85rem;
      line-height: 1.5;
      word-break: break-word;
    }
    .sgd-msg.bot {
      align-self: flex-start;
      background: var(--surface, #11192B);
      border: 1px solid var(--border, rgba(148,163,184,0.16));
      color: var(--text, #F8FAFC);
      border-bottom-left-radius: 4px;
    }
    .sgd-msg.user {
      align-self: flex-end;
      background: linear-gradient(135deg, #2563EB, #4F46E5);
      color: #fff;
      border-bottom-right-radius: 4px;
    }
    .sgd-msg a {
      color: #38BDF8;
      font-weight: 600;
      text-decoration: underline;
    }
    .sgd-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 10px 14px 6px;
      background: var(--surface, #11192B);
      border-top: 1px solid var(--border, rgba(148,163,184,0.14));
    }
    .sgd-chip {
      background: var(--surface-2, #172238);
      color: var(--text, #F8FAFC);
      border: 1px solid var(--border, rgba(148,163,184,0.2));
      border-radius: 99px;
      padding: 5px 11px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .sgd-chip:hover {
      border-color: #7C3AED;
      background: rgba(124, 58, 237, 0.16);
    }
    .sgd-chat-foot {
      display: flex;
      gap: 8px;
      padding: 10px 12px 12px;
      background: var(--surface, #11192B);
      border-top: 1px solid var(--border, rgba(148,163,184,0.12));
    }
    .sgd-chat-foot input {
      flex: 1;
      min-width: 0;
      background: var(--bg-2, #0B1120);
      color: var(--text, #F8FAFC);
      border: 1px solid var(--border, rgba(148,163,184,0.2));
      border-radius: 99px;
      padding: 9px 14px;
      font-size: 0.84rem;
      outline: none;
    }
    .sgd-chat-foot input:focus {
      border-color: #7C3AED;
    }
    .sgd-chat-send {
      background: linear-gradient(135deg, #2563EB, #7C3AED);
      color: #fff;
      border: none;
      border-radius: 99px;
      padding: 0 16px;
      font-weight: 700;
      font-size: 0.82rem;
      cursor: pointer;
      white-space: nowrap;
    }
    @media (max-width: 768px) {
      #sgd-chat-btn {
        bottom: 16px;
        right: 16px;
        width: 48px;
        height: 48px;
        font-size: 1.3rem;
      }
      #sgd-chat-box {
        bottom: 72px;
        right: 12px;
        left: 12px;
        width: auto;
        max-width: none;
        max-height: 70vh;
      }
    }
  `;
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.id = 'sgd-chat-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Open Support Chat');
  btn.innerHTML = '💬<span id="sgd-chat-badge">1</span>';

  const box = document.createElement('div');
  box.id = 'sgd-chat-box';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Suraj Goswami Digital Chat');
  box.innerHTML = `
    <div class="sgd-chat-head">
      <div>
        <div class="sgd-chat-title">Suraj Goswami Digital</div>
        <div class="sgd-chat-sub">Website, SEO &amp; AI Assistant · Online</div>
      </div>
      <button type="button" class="sgd-chat-close" id="sgd-chat-close" aria-label="Close chat">✕</button>
    </div>
    <div class="sgd-chat-body" id="sgd-chat-body">
      <div class="sgd-msg bot">Namaste! 👋 Website banwani hai, SEO karwana hai ya payment/order ki jaankari chahiye? Neeche option chunein ya message likhein!</div>
    </div>
    <div class="sgd-chips" id="sgd-chat-chips">
      <button type="button" class="sgd-chip" data-q="pricing">💰 Pricing</button>
      <button type="button" class="sgd-chip" data-q="readymade">🌐 24h Website</button>
      <button type="button" class="sgd-chip" data-q="software">💾 Software Store</button>
      <button type="button" class="sgd-chip" data-q="earthvasi">📹 EarthVasi</button>
      <button type="button" class="sgd-chip" data-q="payment">💳 Pay / Advance</button>
      <button type="button" class="sgd-chip" data-q="whatsapp">📲 WhatsApp Suraj</button>
    </div>
    <form class="sgd-chat-foot" id="sgd-chat-form">
      <input type="text" id="sgd-chat-input" placeholder="Apna sawal ya phone number likhein..." autocomplete="off">
      <button type="submit" class="sgd-chat-send">Send</button>
    </form>
  `;

  document.body.appendChild(btn);
  document.body.appendChild(box);

  const bodyEl = document.getElementById('sgd-chat-body');
  const badgeEl = document.getElementById('sgd-chat-badge');
  const inputEl = document.getElementById('sgd-chat-input');

  function appendMsg(htmlText, sender) {
    const div = document.createElement('div');
    div.className = 'sgd-msg ' + sender;
    if (sender === 'user') {
      div.textContent = htmlText;
    } else {
      div.innerHTML = htmlText;
    }
    bodyEl.appendChild(div);
    bodyEl.scrollTop = bodyEl.scrollHeight;
  }

  function saveChatLead(msgText) {
    const fd = new FormData();
    fd.append('name', 'Chat Visitor');
    fd.append('phone', (msgText.match(/\d{10,12}/) || [''])[0]);
    fd.append('service', 'Website Chat Enquiry');
    fd.append('message', msgText);
    fetch(prefix + 'api/save-lead', { method: 'POST', body: fd }).catch(() => {
      fetch(prefix + 'assets/php/save-lead.php', { method: 'POST', body: fd }).catch(() => {});
    });
  }

  function getReply(raw) {
    const q = raw.toLowerCase();
    if (q.includes('pricing') || q.includes('price') || q.includes('rate') || q.includes('cost') || q.includes('kitna')) {
      return `Hamare standard website packages:<br>• Starter Business Website: <strong>₹7,999</strong> (50% adv ₹4,000)<br>• Professional WordPress + Blog: <strong>₹14,999</strong><br>• Business / E-commerce: <strong>₹29,999</strong><br>• Monthly SEO: <strong>₹5,999/mo</strong><br><br><a href="${prefix}pricing.html">Full Pricing Dekhein →</a> | <a href="${prefix}payment.html">Book Slot →</a>`;
    }
    if (q.includes('readymade') || q.includes('24h') || q.includes('template')) {
      return `Ready-Made Websites sirf 24 ghante mein live ho jati hain (<strong>₹4,999 – ₹8,999</strong>), aur <strong>SurajRank Pro Theme</strong> <strong>₹1,999</strong> mein instant ZIP milti hai.<br><br><a href="${prefix}ready-made-websites.html">Templates Dekhein →</a>`;
    }
    if (q.includes('software') || q.includes('anime') || q.includes('apk') || q.includes('exe') || q.includes('license') || q.includes('pro key')) {
      return `Hamare 2 AI apps GitHub se <strong>100% Free</strong> download kar sakte hain, aur Cloud AI + Screen Control ke liye instant <strong>EV-... Pro Key</strong> le sakte hain:<br>• <strong>Hybrid Anime AI (Windows PC v3.25.0)</strong><br>• <strong>Anime Buddy (Android APK v4.22.0)</strong><br>Plans: <strong>₹149/mo</strong> ya <strong>₹999/yr</strong>.<br><br><a href="${prefix}software.html">Software Store Kholein →</a>`;
    }
    if (q.includes('earthvasi') || q.includes('video chat')) {
      return `<strong>EarthVasi</strong> hamara global random video chat platform hai — 50+ countries mein under 3 seconds instant connect, Friends &amp; Rooms, 50 Boost Tokens, AI safety moderation, Android APK aur instant UPI / PayPal gifting ke saath! Live dekhein: <a href="https://earthvasi.com/" target="_blank" rel="noopener">earthvasi.com ↗</a>`;
    }
    if (q.includes('payment') || q.includes('pay') || q.includes('advance') || q.includes('upi') || q.includes('razorpay')) {
      return `Aap 50% advance ya full payment UPI / Razorpay se kar sakte hain. Payment ke baad order slip seedhe Suraj ke WhatsApp par receive hoti hai.<br><br><a href="${prefix}payment.html">Payment Page Kholein →</a>`;
    }
    if (q.includes('whatsapp') || q.includes('call') || q.includes('contact') || q.includes('suraj')) {
      return `Seedha Suraj se baat karne ke liye WhatsApp par message karein:<br><br><a href="https://wa.me/${WA_NUM}?text=${encodeURIComponent('Hi Suraj! Website / Project ke baare mein baat karni hai.')}" target="_blank" rel="noopener">📲 WhatsApp (+91 72890 56643) →</a>`;
    }
    if (/\d{10}/.test(q)) {
      saveChatLead(raw);
      return `Shukriya! Aapka number &amp; message note ho gaya hai. Turant reply ke liye <a href="https://wa.me/${WA_NUM}?text=${encodeURIComponent('Hi Suraj! Mera message: ' + raw)}" target="_blank" rel="noopener">WhatsApp par click karein →</a>`;
    }
    saveChatLead(raw);
    return `Dhanyavaad! Aapka sawal note ho gaya hai. Quick consultation ya custom quote ke liye <a href="${prefix}payment.html">50% Advance Book karein</a> ya seedha <a href="https://wa.me/${WA_NUM}?text=${encodeURIComponent('Hi Suraj! ' + raw)}" target="_blank" rel="noopener">WhatsApp par bhejein →</a>`;
  }

  function toggleChat(forceOpen) {
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : !box.classList.contains('open');
    box.classList.toggle('open', willOpen);
    if (willOpen && badgeEl) {
      badgeEl.style.display = 'none';
    }
    if (willOpen && inputEl) {
      setTimeout(() => inputEl.focus(), 80);
    }
  }

  btn.addEventListener('click', () => toggleChat());
  document.getElementById('sgd-chat-close').addEventListener('click', () => toggleChat(false));

  document.getElementById('sgd-chat-chips').addEventListener('click', (e) => {
    const chip = e.target.closest('.sgd-chip');
    if (!chip) return;
    const label = chip.textContent.trim();
    appendMsg(label, 'user');
    setTimeout(() => appendMsg(getReply(chip.dataset.q || label), 'bot'), 180);
  });

  document.getElementById('sgd-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputEl.value.trim();
    if (!val) return;
    appendMsg(val, 'user');
    inputEl.value = '';
    setTimeout(() => appendMsg(getReply(val), 'bot'), 220);
  });
})();
