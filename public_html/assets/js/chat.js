/* ============================================================
   SURAJ GOSWAMI DIGITAL — AI CHAT WIDGET
   Custom chat with auto-responses
   ============================================================ */

(function () {
  'use strict';

  // ─── CONFIG ───────────────────────────────────────────────
  const CHAT_CONFIG = {
    agentName: 'Suraj Goswami',
    agentRole: 'Web Designer & Digital Expert',
    agentAvatar: 'assets/images/suraj-goswami.webp',
    whatsappNumber: '917289056643',
    responseDelay: 800, // ms

    // Auto greeting after X seconds
    greetAfter: 5,

  };

  // ─── AUTO RESPONSES ───────────────────────────────────────
  const AUTO_RESPONSES = {
    // Keywords → Response
    'website|site|design|banao|banana|chahiye': [
      '👋 Great! Main aapke liye ek amazing website bana sakta hoon.',
      '💡 Mere paas 3 packages hain:\n\n🔹 Starter — ₹4,999 (5 pages)\n🔹 Professional — ₹12,999 (WordPress + Blog)\n🔹 Business — ₹24,999 (E-commerce + AI)\n\nKaunsa aapke liye sahi rahega?'
    ],
    'price|pricing|cost|kitna|rate|charge|fees': [
      '💰 Mere pricing plans:\n\n🌐 Website Design: ₹4,999 se shuru\n📈 SEO: ₹3,999/month\n🎨 Ready-Made Sites: ₹3,499 se\n\nSaari details yahan dekho 👉',
      '<a href="pricing.html" style="color:var(--accent);">Pricing Page →</a>'
    ],
    'seo|ranking|google|rank': [
      '📈 SEO mein main expert hoon!',
      'Maine 150+ websites ko Google Page 1 pe rank karaya hai.\n\n✅ Technical SEO\n✅ Local SEO\n✅ Content Strategy\n✅ Link Building\n\nFree SEO audit chahiye? WhatsApp karo!'
    ],
    'ready|template|instant|24 hour|jaldi': [
      '⚡ Ready-Made websites 24 hours mein live!',
      '🏨 Hotel | 🎓 School | 🍽️ Restaurant | 🛒 E-commerce\n\nBas apna niche batao — main perfect template suggest karunga!'
    ],
    'ai|chatbot|tools|automation': [
      '🤖 AI tools mein specialise karta hoon!',
      'Main custom AI chatbots, content generators aur automation tools banata hoon.\n\nFree AI tools bhi hain mere paas 👉 <a href="ai-tools.html" style="color:var(--accent);">Check karo →</a>'
    ],
    'payment|pay|razorpay|upi': [
      '💳 Payment bahut aasaan hai!',
      '✅ UPI: suraj1461997-3@okhdfcbank\n✅ Razorpay: Cards, Net Banking, Wallets\n\nSecure payment page 👉 <a href="payment.html" style="color:var(--accent);">Pay Now →</a>'
    ],
    'contact|call|phone|number': [
      '📞 Mujhse directly baat karo!',
      '💬 WhatsApp: +91 72890 56643\n📧 Email: suraj@surajgoswami.pro\n\nAbhi WhatsApp karo — main usually 5 minutes mein reply karta hoon! 😊'
    ],
    'portfolio|work|example|sample|previous': [
      '🎨 150+ projects deliver kar chuka hoon!',
      'Hotels, schools, restaurants, startups — sab ke liye kaam kiya hai.\n\nMera portfolio dekho 👉 <a href="portfolio.html" style="color:var(--accent);">Portfolio →</a>'
    ],
    'hello|hi|hii|hey|namaste|helo|helllo': [
      'Namaste! 🙏 Main Suraj hoon.',
      'Aapki kya help kar sakta hoon?\n\n🌐 Website Design\n📈 SEO Services\n🤖 AI Tools\n🎨 Ready-Made Sites\n\nKoi bhi option choose karo ya seedha apna sawaal poochho!'
    ],
    'thank|thanks|shukriya|dhanyawad': [
      'Bahut shukriya! 😊 Aapki service karna mera pleasure hai.',
      'Koi aur sawaal ho toh zaroor poochho! WhatsApp pe bhi available hoon. 💬'
    ],
    'default': [
      'Samajh gaya! 😊',
      'Is topic ke liye mujhse seedha WhatsApp pe baat karo — main personally help karunga! 👇'
    ]
  };

  // ─── QUICK REPLIES ────────────────────────────────────────
  const QUICK_REPLIES = [
    { text: '🌐 Website Chahiye', msg: 'Mujhe website banani hai' },
    { text: '💰 Pricing Dekhni Hai', msg: 'Pricing kya hai?' },
    { text: '📈 SEO Help', msg: 'SEO services ke baare mein batao' },
    { text: '⚡ Ready-Made Site', msg: 'Ready-made website chahiye' },
    { text: '💳 Payment Karna Hai', msg: 'Payment kaise karein?' },
    { text: '📞 Call/WhatsApp', msg: 'Contact number chahiye' },
  ];

  // ─── STATE ────────────────────────────────────────────────
  let isOpen = false;
  let hasGreeted = false;
  let messageCount = 0;

  // ─── CREATE WIDGET HTML ───────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    #sgd-chat-btn {
      position: fixed; bottom: 24px; right: 20px; z-index: 997;
      width: 54px; height: 54px; border-radius: 50%;
      background: linear-gradient(135deg, #2563EB, #7C3AED);
      color: #fff; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      font-size: 1.35rem;
      box-shadow: 0 4px 20px rgba(37,99,235,0.5);
      transition: all 0.3s ease;
      animation: chatPulse 2.5s infinite;
    }
    #sgd-chat-btn.has-tawk {
      bottom: 92px;
      right: 20px;
    }
    #sgd-chat-btn:hover { transform: scale(1.1); }
    #sgd-chat-btn.open { animation: none; background: linear-gradient(135deg, #EF4444, #DC2626); font-size:1.1rem; }
    @keyframes chatPulse {
      0%,100% { box-shadow: 0 4px 20px rgba(37,99,235,0.5); }
      50% { box-shadow: 0 4px 30px rgba(37,99,235,0.8), 0 0 0 8px rgba(37,99,235,0.15); }
    }
    #sgd-chat-badge {
      position: absolute; top: -4px; right: -4px;
      width: 18px; height: 18px; border-radius: 50%;
      background: #EF4444; color: #fff;
      font-size: 0.65rem; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      border: 2px solid var(--bg, #0A0F1E);
      animation: badgePop 0.3s ease;
    }
    @keyframes badgePop { from{transform:scale(0)} to{transform:scale(1)} }
    #sgd-chat-window {
      position: fixed; bottom: 90px; right: 20px; z-index: 999;
      width: 340px; height: 480px; max-height: calc(100vh - 120px);
      background: var(--surface, #1A2235);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 20px;
      display: flex; flex-direction: column;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5);
      transform: scale(0.85) translateY(20px);
      opacity: 0; visibility: hidden;
      transform-origin: bottom right;
      transition: all 0.3s cubic-bezier(0.4,0,0.2,1);
      overflow: hidden;
    }
    #sgd-chat-window.has-tawk {
      bottom: 158px;
      max-height: calc(100vh - 180px);
    }
    #sgd-chat-window.open {
      transform: scale(1) translateY(0);
      opacity: 1; visibility: visible;
    }
    .chat-header {
      background: linear-gradient(135deg, #2563EB, #7C3AED);
      padding: 16px 20px;
      display: flex; align-items: center; gap: 12px;
      flex-shrink: 0;
    }
    .chat-agent-avatar {
      width: 40px; height: 40px; border-radius: 50%;
      border: 2px solid rgba(255,255,255,0.3);
      object-fit: cover; object-position: top center;
      flex-shrink: 0;
    }
    .chat-agent-avatar-fallback {
      width: 40px; height: 40px; border-radius: 50%;
      background: rgba(255,255,255,0.2);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.1rem; font-weight: 700; color: #fff;
      flex-shrink: 0;
    }
    .chat-agent-name { font-weight: 700; color: #fff; font-size: 0.9rem; }
    .chat-agent-role { font-size: 0.72rem; color: rgba(255,255,255,0.75); }
    .chat-status {
      display: flex; align-items: center; gap: 5px;
      font-size: 0.7rem; color: rgba(255,255,255,0.85); margin-top: 2px;
    }
    .chat-status-dot {
      width: 6px; height: 6px; border-radius: 50%; background: #4ADE80;
      animation: blink 2s infinite;
    }
    @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.4} }
    .chat-body {
      flex: 1; overflow-y: auto; padding: 16px;
      display: flex; flex-direction: column; gap: 10px;
      scroll-behavior: smooth;
    }
    .chat-body::-webkit-scrollbar { width: 4px; }
    .chat-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
    .chat-msg {
      max-width: 82%; display: flex; flex-direction: column; gap: 3px;
      animation: msgIn 0.3s ease;
    }
    @keyframes msgIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    .chat-msg.bot { align-self: flex-start; }
    .chat-msg.user { align-self: flex-end; }
    .chat-bubble {
      padding: 10px 14px; border-radius: 16px;
      font-size: 0.83rem; line-height: 1.55;
      word-break: break-word;
    }
    .chat-msg.bot .chat-bubble {
      background: rgba(255,255,255,0.07);
      color: #e2e8f0; border-bottom-left-radius: 4px;
    }
    .chat-msg.user .chat-bubble {
      background: linear-gradient(135deg, #2563EB, #7C3AED);
      color: #fff; border-bottom-right-radius: 4px;
    }
    .chat-time { font-size: 0.65rem; color: rgba(255,255,255,0.3); padding: 0 4px; }
    .chat-msg.user .chat-time { text-align: right; }
    .chat-typing {
      display: flex; gap: 4px; align-items: center;
      padding: 10px 14px;
      background: rgba(255,255,255,0.07);
      border-radius: 16px; border-bottom-left-radius: 4px;
      width: fit-content;
    }
    .chat-typing span {
      width: 6px; height: 6px; border-radius: 50%;
      background: rgba(255,255,255,0.4);
      animation: typingDot 1.2s infinite;
    }
    .chat-typing span:nth-child(2) { animation-delay: 0.2s; }
    .chat-typing span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes typingDot { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }
    .quick-replies {
      padding: 8px 12px; flex-shrink: 0;
      display: flex; gap: 6px; flex-wrap: wrap;
      border-top: 1px solid rgba(255,255,255,0.06);
    }
    .qr-btn {
      background: rgba(37,99,235,0.15);
      border: 1px solid rgba(37,99,235,0.3);
      color: #93c5fd; border-radius: 99px;
      padding: 5px 12px; font-size: 0.72rem; font-weight: 600;
      cursor: pointer; transition: all 0.2s ease;
      white-space: nowrap;
      font-family: inherit;
    }
    .qr-btn:hover { background: rgba(37,99,235,0.3); color: #fff; }
    .chat-input-row {
      display: flex; gap: 8px; align-items: center;
      padding: 12px 16px; flex-shrink: 0;
      border-top: 1px solid rgba(255,255,255,0.06);
    }
    .chat-input {
      flex: 1; background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 99px; padding: 9px 16px;
      color: #e2e8f0; font-size: 0.83rem;
      font-family: inherit; outline: none;
      transition: border 0.2s;
    }
    .chat-input::placeholder { color: rgba(255,255,255,0.3); }
    .chat-input:focus { border-color: rgba(37,99,235,0.5); }
    .chat-send-btn {
      width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
      background: linear-gradient(135deg, #2563EB, #7C3AED);
      color: #fff; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.9rem; transition: transform 0.2s;
    }
    .chat-send-btn:hover { transform: scale(1.1); }
    .chat-wa-btn {
      display: flex; align-items: center; justify-content: center; gap: 6px;
      background: linear-gradient(135deg, #25D366, #128C7E);
      color: #fff; border: none; border-radius: 99px;
      padding: 7px 14px; font-size: 0.75rem; font-weight: 700;
      cursor: pointer; text-decoration: none;
      transition: transform 0.2s; font-family: inherit;
      flex-shrink: 0;
    }
    .chat-wa-btn:hover { transform: scale(1.05); color: #fff; }
    body.light-mode #sgd-chat-window {
      background: #fff;
      border-color: rgba(37,99,235,0.12);
    }
    body.light-mode .chat-msg.bot .chat-bubble { background: #f1f5f9; color: #1e293b; }
    body.light-mode .chat-input { background: #f8fafc; border-color: #e2e8f0; color: #1e293b; }
    body.light-mode .chat-input::placeholder { color: #94a3b8; }
    body.light-mode .chat-body::-webkit-scrollbar-thumb { background: #e2e8f0; }
    body.light-mode .quick-replies { border-color: #e2e8f0; }
    body.light-mode .chat-input-row { border-color: #e2e8f0; }
    body.light-mode .chat-typing { background: #f1f5f9; }
    body.light-mode .chat-typing span { background: #94a3b8; }
    body.light-mode .chat-time { color: #94a3b8; }
    @media (max-width: 768px) {
      #sgd-chat-window { width: calc(100vw - 32px); right: 16px; bottom: 88px; max-height: calc(100vh - 110px); }
      #sgd-chat-window.has-tawk { bottom: 154px; max-height: calc(100vh - 176px); }
      #sgd-chat-btn { right: 16px; bottom: 18px; }
      #sgd-chat-btn.has-tawk { right: 16px; bottom: 88px; }
    }
  `;
  document.head.appendChild(style);

  // ─── CREATE DOM ──────────────────────────────────────────
  const now = () => {
    const d = new Date();
    return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  };

  const widget = document.createElement('div');
  widget.innerHTML = `
    <!-- Chat Button -->
    <button id="sgd-chat-btn" aria-label="Open chat" title="Chat with Suraj">
      💬
      <div id="sgd-chat-badge">1</div>
    </button>

    <!-- Chat Window -->
    <div id="sgd-chat-window" role="dialog" aria-label="Chat with Suraj Goswami">
      <div class="chat-header">
        <img class="chat-agent-avatar" src="${CHAT_CONFIG.agentAvatar}" alt="Suraj Goswami"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
        <div class="chat-agent-avatar-fallback" style="display:none;">S</div>
        <div style="flex:1;">
          <div class="chat-agent-name">${CHAT_CONFIG.agentName}</div>
          <div class="chat-agent-role">${CHAT_CONFIG.agentRole}</div>
          <div class="chat-status">
            <div class="chat-status-dot"></div>
            <span>Online — Usually replies in minutes</span>
          </div>
        </div>
        <button onclick="window.SGDChat.close()" style="background:none;border:none;color:rgba(255,255,255,0.7);font-size:1.1rem;cursor:pointer;padding:4px;">✕</button>
      </div>

      <div class="chat-body" id="sgd-chat-body"></div>

      <div class="quick-replies" id="sgd-quick-replies">
        ${QUICK_REPLIES.map(qr => `<button class="qr-btn" onclick="window.SGDChat.sendQuick('${qr.msg}')">${qr.text}</button>`).join('')}
      </div>

      <div class="chat-input-row">
        <input type="text" class="chat-input" id="sgd-chat-input"
               placeholder="Apna sawaal likho..." autocomplete="off"
               onkeydown="if(event.key==='Enter') window.SGDChat.send()">
        <a href="https://wa.me/${CHAT_CONFIG.whatsappNumber}" class="chat-wa-btn" target="_blank" rel="noopener" title="WhatsApp">
          <span>💬</span>
        </a>
        <button class="chat-send-btn" onclick="window.SGDChat.send()" aria-label="Send">➤</button>
      </div>
    </div>
  `;
  document.body.appendChild(widget);

  const chatBtn    = document.getElementById('sgd-chat-btn');
  const chatWindow = document.getElementById('sgd-chat-window');
  const chatBody   = document.getElementById('sgd-chat-body');
  const chatInput  = document.getElementById('sgd-chat-input');
  const badge      = document.getElementById('sgd-chat-badge');

  function syncTawkOffset() {
    const hasTawk = Boolean(window.Tawk_API || document.querySelector('script[src*="tawk.to"]'));
    chatBtn.classList.toggle('has-tawk', hasTawk);
    chatWindow.classList.toggle('has-tawk', hasTawk);
  }
  syncTawkOffset();
  window.addEventListener('DOMContentLoaded', syncTawkOffset);

  // ─── HELPERS ─────────────────────────────────────────────
  function addMsg(text, type = 'bot') {
    const msg = document.createElement('div');
    msg.className = `chat-msg ${type === 'user' ? 'user' : 'bot'}`;
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble';
    if (type === 'user') {
      bubble.textContent = String(text);
    } else {
      // Static predefined bot replies (only trusted internal href links allowed)
      const str = String(text);
      const linkMatch = str.match(/^(.*)<a\s+href="([^"]+)"(?:\s+style="([^"]*)")?[^>]*>([^<]+)<\/a>(.*)$/s);
      if (linkMatch && /^(https:\/\/wa\.me\/|[a-z0-9-]+\.html)/i.test(linkMatch[2])) {
        if (linkMatch[1]) bubble.appendChild(document.createTextNode(linkMatch[1]));
        const a = document.createElement('a');
        a.href = linkMatch[2];
        if (linkMatch[3]) a.style.cssText = linkMatch[3];
        if (linkMatch[2].startsWith('https://')) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        a.textContent = linkMatch[4];
        bubble.appendChild(a);
        if (linkMatch[5]) bubble.appendChild(document.createTextNode(linkMatch[5]));
      } else {
        bubble.textContent = str;
      }
      bubble.style.whiteSpace = 'pre-line';
    }
    const timeEl = document.createElement('div');
    timeEl.className = 'chat-time';
    timeEl.textContent = now();
    msg.appendChild(bubble);
    msg.appendChild(timeEl);
    chatBody.appendChild(msg);
    chatBody.scrollTop = chatBody.scrollHeight;
    messageCount++;
  }

  function showTyping() {
    const t = document.createElement('div');
    t.className = 'chat-msg bot';
    t.id = 'typing-indicator';
    const wrap = document.createElement('div');
    wrap.className = 'chat-typing';
    for (let i = 0; i < 3; i++) wrap.appendChild(document.createElement('span'));
    t.appendChild(wrap);
    chatBody.appendChild(t);
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  function removeTyping() {
    const t = document.getElementById('typing-indicator');
    if (t) t.remove();
  }

  function botReply(messages, delay = 0) {
    setTimeout(() => {
      showTyping();
      messages.forEach((msg, i) => {
        setTimeout(() => {
          if (i === messages.length - 1) removeTyping();
          if (i < messages.length - 1) showTyping();
          addMsg(msg, 'bot');
          // Add WhatsApp CTA after 3rd bot message
          if (messageCount >= 4 && messageCount % 4 === 0) {
            setTimeout(() => {
              addMsg(`<a href="https://wa.me/${CHAT_CONFIG.whatsappNumber}?text=Hi%20Suraj!%20Website%20ke%20baare%20mein%20baat%20karni%20thi." style="display:inline-flex;align-items:center;gap:6px;background:linear-gradient(135deg,#25D366,#128C7E);color:#fff;padding:8px 16px;border-radius:99px;font-size:0.78rem;font-weight:700;text-decoration:none;">💬 WhatsApp pe baat karo</a>`, 'bot');
            }, 400);
          }
        }, (i + 1) * (CHAT_CONFIG.responseDelay + 300));
      });
    }, delay);
  }

  function getResponse(input) {
    const lower = input.toLowerCase();
    for (const [keys, responses] of Object.entries(AUTO_RESPONSES)) {
      if (keys === 'default') continue;
      const keywords = keys.split('|');
      if (keywords.some(k => lower.includes(k))) {
        return responses;
      }
    }
    return AUTO_RESPONSES['default'];
  }

  // ─── GREET ───────────────────────────────────────────────
  setTimeout(() => {
    if (!hasGreeted) {
      hasGreeted = true;
      if (!isOpen) {
        badge.style.display = 'flex';
        chatBtn.style.animation = 'none';
        chatBtn.style.boxShadow = '0 4px 30px rgba(37,99,235,0.8), 0 0 0 8px rgba(37,99,235,0.2)';
      }
      // Pre-load greeting message
      addMsg('👋 Namaste! Main Suraj hoon. Kaise help kar sakta hoon aapki?', 'bot');
      setTimeout(() => {
        addMsg('Website design, SEO, AI tools — kuch bhi poochho! 😊', 'bot');
      }, 800);
    }
  }, CHAT_CONFIG.greetAfter * 1000);

  // ─── TOGGLE ──────────────────────────────────────────────
  window.SGDChat = {
    toggle() {
      isOpen = !isOpen;
      chatWindow.classList.toggle('open', isOpen);
      chatBtn.classList.toggle('open', isOpen);
      chatBtn.textContent = isOpen ? '✕' : '💬';
      if (isOpen) {
        badge.style.display = 'none';
        chatBtn.appendChild(badge);
        chatBody.scrollTop = chatBody.scrollHeight;
        setTimeout(() => chatInput.focus(), 300);
      }
    },
    close() {
      isOpen = false;
      chatWindow.classList.remove('open');
      chatBtn.classList.remove('open');
      chatBtn.textContent = '💬';
      chatBtn.appendChild(badge);
    },
    send() {
      const text = chatInput.value.trim();
      if (!text) return;
      addMsg(text, 'user');
      chatInput.value = '';
      // Hide quick replies after first message
      document.getElementById('sgd-quick-replies').style.display = 'none';
      botReply(getResponse(text));
    },
    sendQuick(msg) {
      addMsg(msg, 'user');
      document.getElementById('sgd-quick-replies').style.display = 'none';
      botReply(getResponse(msg));
    }
  };

  chatBtn.addEventListener('click', window.SGDChat.toggle);

})();
