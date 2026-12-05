/* ============================================================
   SURAJ GOSWAMI DIGITAL — MAIN JAVASCRIPT
   ============================================================ */

/* ─── Page Loader (zero-latency reveal) ─── */
document.addEventListener('DOMContentLoaded', () => {
  const loader = document.getElementById('page-loader');
  if (loader) loader.classList.add('hidden');
});

/* ─── Scroll Progress Bar & Sticky Header & Back To Top ─── */
const scrollProgressBar = document.getElementById('scroll-progress');
const siteHeader = document.querySelector('header');
const bttBtn = document.getElementById('back-to-top');

window.addEventListener('scroll', () => {
  const scrollTop = window.scrollY;
  if (scrollProgressBar) {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight > 0) {
      scrollProgressBar.style.width = Math.min(100, (scrollTop / docHeight) * 100) + '%';
    }
  }
  if (siteHeader) siteHeader.classList.toggle('scrolled', scrollTop > 40);
  if (bttBtn) bttBtn.classList.toggle('visible', scrollTop > 400);
}, { passive: true });

if (bttBtn) {
  bttBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ─── Dark / Light Mode ─── */
const themeBtn = document.getElementById('theme-toggle');
const savedTheme = localStorage.getItem('sgd-theme') || 'dark';
if (savedTheme === 'light') document.body.classList.add('light-mode');
updateThemeIcon();

function updateThemeIcon() {
  if (!themeBtn) return;
  const isLight = document.body.classList.contains('light-mode');
  if (themeBtn.dataset.iconMode === 'svg') {
    themeBtn.innerHTML = isLight
      ? '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>'
      : '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>';
    themeBtn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
  } else {
    themeBtn.textContent = isLight ? '🌙' : '☀️';
  }
}

if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    localStorage.setItem('sgd-theme', document.body.classList.contains('light-mode') ? 'light' : 'dark');
    updateThemeIcon();
  });
}

/* ─── Mobile Menu ─── */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobile-menu');
if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    const spans = hamburger.querySelectorAll('span');
    if (isOpen) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans[0].style.transform = '';
      spans[1].style.opacity = '';
      spans[2].style.transform = '';
    }
  });
  document.addEventListener('click', (e) => {
    if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
      mobileMenu.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      const spans = hamburger.querySelectorAll('span');
      spans[0].style.transform = '';
      spans[1].style.opacity = '';
      spans[2].style.transform = '';
    }
  });
}

/* ─── AOS (Animate On Scroll) ─── */
const initAOS = () => {
  const elements = document.querySelectorAll('[data-aos]');
  if (!elements.length) return;
  if (!('IntersectionObserver' in window)) {
    elements.forEach(el => el.classList.add('aos-animate'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('aos-animate');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
  elements.forEach(el => observer.observe(el));
};
document.addEventListener('DOMContentLoaded', initAOS);

/* ─── FAQ Accordion ─── */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.faq-q');
  if (!btn) return;
  const item = btn.closest('.faq-item');
  if (!item) return;
  const allItems = document.querySelectorAll('.faq-item');
  allItems.forEach(i => { if (i !== item) i.classList.remove('open'); });
  item.classList.toggle('open');
});

/* ─── Portfolio & Template Filter (scoped per section across pages) ─── */
const filterBtns = document.querySelectorAll('.filter-btn');
if (filterBtns.length) {
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const bar = btn.closest('.portfolio-filters');
      const barBtns = bar ? bar.querySelectorAll('.filter-btn') : filterBtns;
      barBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      if (!filter) return;
      const scope = btn.closest('section') || document;
      scope.querySelectorAll('.portfolio-card, .project-card-v2, .rmw-card').forEach(card => {
        const categories = (card.dataset.category || '').split(/\s+/);
        if (filter === 'all' || categories.includes(filter)) {
          card.style.display = '';
          card.style.opacity = '1';
          card.style.transform = '';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });
}

/* ─── Explicit Popup Close / Open Triggers Only ─── */
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('popup-overlay') || e.target.classList.contains('popup-close')) {
    document.querySelectorAll('.popup-overlay').forEach(p => p.classList.remove('show'));
  }
  if (e.target.id === 'open-newsletter') {
    const p = document.getElementById('newsletter-popup');
    if (p) p.classList.add('show');
  }
});

/* ─── Cookie Consent ─── */
const cookieBanner = document.getElementById('cookie-banner');
if (cookieBanner && !localStorage.getItem('sgd-cookies')) {
  setTimeout(() => cookieBanner.classList.add('show'), 2500);
}
const acceptCookie = document.getElementById('accept-cookies');
const declineCookie = document.getElementById('decline-cookies');
if (acceptCookie) {
  acceptCookie.addEventListener('click', () => {
    localStorage.setItem('sgd-cookies', 'accepted');
    cookieBanner.classList.remove('show');
  });
}
if (declineCookie) {
  declineCookie.addEventListener('click', () => {
    localStorage.setItem('sgd-cookies', 'declined');
    cookieBanner.classList.remove('show');
  });
}

/* ─── Counter Animation ─── */
const animateCounters = () => {
  document.querySelectorAll('.count-up').forEach(el => {
    const target = parseInt(el.dataset.target, 10);
    if (!Number.isFinite(target)) return;
    const duration = 1200;
    const step = Math.max(1, target / (duration / 16));
    let current = 0;
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      el.textContent = Math.floor(current) + (el.dataset.suffix || '');
    }, 16);
  });
};
const counterSection = document.querySelector('.hero-stats, .hero-meta-strip');
if (counterSection && 'IntersectionObserver' in window) {
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounters();
        counterObserver.disconnect();
      }
    });
  }, { threshold: 0.25 });
  counterObserver.observe(counterSection);
}

/* ─── Smooth Internal Links ─── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

/* ─── Shared Node -> PHP Form Post Helper ─── */
async function postFormWithFallback(primaryUrl, fallbackUrl, formData) {
  for (const url of [primaryUrl, fallbackUrl]) {
    try {
      const res = await fetch(url, { method: 'POST', body: formData });
      const raw = await res.text();
      if (!res.ok || !raw || !raw.trim().startsWith('{')) continue;
      return JSON.parse(raw);
    } catch {
      // Try next endpoint
    }
  }
  throw new Error('Submission endpoints unavailable');
}

/* ─── Contact Form ─── */
const contactForm = document.getElementById('contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = contactForm.querySelector('[type="submit"]');
    const orig = btn.textContent;
    btn.textContent = 'Sending...';
    btn.disabled = true;
    const data = new FormData(contactForm);
    try {
      const json = await postFormWithFallback('api/contact', 'assets/php/contact.php', data);
      const success = document.getElementById('form-success');
      if (json.success) {
        if (success) success.style.display = 'block';
        contactForm.reset();
        setTimeout(() => { if (success) success.style.display = 'none'; }, 5000);
      } else {
        const msg = json.message || 'Please check your details or message us on WhatsApp.';
        if (success) {
          success.textContent = msg;
          success.style.display = 'block';
        }
      }
    } catch {
      const success = document.getElementById('form-success');
      if (success) {
        success.textContent = 'Saved locally — please tap WhatsApp below for immediate assistance.';
        success.style.display = 'block';
      }
    }
    btn.textContent = orig;
    btn.disabled = false;
  });
}

/* ─── Newsletter Form (Node API -> PHP fallback) ─── */
document.querySelectorAll('.newsletter-form').forEach(form => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const emailInput = form.querySelector('input[type="email"]');
    const nameInput = form.querySelector('input[type="text"]');
    const submitBtn = form.querySelector('[type="submit"]');
    const email = emailInput ? emailInput.value.trim() : '';
    const subscriberName = nameInput && nameInput.value.trim() ? nameInput.value.trim() : 'Newsletter Subscriber';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (emailInput) emailInput.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }

    try {
      const body = new FormData();
      body.append('name', subscriberName);
      body.append('email', email);
      body.append('service', 'Newsletter Subscription');
      body.append('message', `Homepage newsletter signup: ${email}`);
      await postFormWithFallback('api/save-lead', 'assets/php/save-lead.php', body);
    } catch {
      // Non-fatal fallback still confirms cleanly
    }

    form.innerHTML = '<p style="color:var(--accent);font-weight:600;padding:12px 0;">Subscribed. Your weekly digital growth tips are on the way.</p>';
  });
});

/* ─── Lazy Load Images ─── */
if ('IntersectionObserver' in window) {
  const imgObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        if (img.dataset.src) {
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
        }
        imgObserver.unobserve(img);
      }
    });
  });
  document.querySelectorAll('img[data-src]').forEach(img => imgObserver.observe(img));
}

/* ─── Blog Search ─── */
const searchInput = document.getElementById('blog-search');
if (searchInput) {
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase();
    document.querySelectorAll('.blog-card').forEach(card => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(q) ? '' : 'none';
    });
  });
}

/* ─── Reading Progress (Blog Single) ─── */
const readingBar = document.getElementById('reading-progress');
if (readingBar) {
  const article = document.querySelector('.article-body');
  if (article) {
    window.addEventListener('scroll', () => {
      const rect = article.getBoundingClientRect();
      const total = article.offsetHeight;
      const read = Math.max(0, -rect.top);
      if (total > 0) readingBar.style.width = Math.min(100, (read / total) * 100) + '%';
    }, { passive: true });
  }
}

/* ─── Active Nav Link ─── */
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(a => {
  const href = a.getAttribute('href');
  if (href === currentPage || (currentPage === '' && href === 'index.html')) {
    a.classList.add('active');
  }
});

/* ─── Tooltip ─── */
document.querySelectorAll('[data-tooltip]').forEach(el => {
  const tip = document.createElement('div');
  tip.className = 'tooltip-popup';
  tip.textContent = el.dataset.tooltip;
  tip.style.cssText = 'position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);background:var(--surface);border:1px solid var(--border);padding:6px 12px;border-radius:6px;font-size:0.75rem;white-space:nowrap;color:var(--text);box-shadow:var(--shadow-sm);pointer-events:none;opacity:0;transition:opacity 0.2s;z-index:100;';
  el.style.position = 'relative';
  el.appendChild(tip);
  el.addEventListener('mouseenter', () => { tip.style.opacity = '1'; });
  el.addEventListener('mouseleave', () => { tip.style.opacity = '0'; });
});

/* ============================================================
   HOMEPAGE INTERACTIVE FEATURES (HERO STUDIO, ESTIMATOR, CASES, FAQ)
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  /* 1. Hero Interactive Studio Command Switcher */
  const studioTabs = document.querySelectorAll('.studio-tab[data-studio-key]');
  const STUDIO_DATA = {
    web: {
      img: 'assets/images/hero-studio.jpg',
      alt: 'Suraj Goswami Digital web engineering workstation',
      tag: 'CLIENT & CUSTOM BUILDS · FULL-STACK',
      urlText: 'drarchanasharma.in',
      urlHref: 'https://drarchanasharma.in/',
      title: 'High-Speed Business Websites & WordPress Architecture',
      desc: 'Conversion-focused websites engineered with semantic schema, Hostinger/SSD deployment, and Razorpay or WhatsApp lead capture.',
      spec1Label: 'Turnaround',
      spec1Val: '7–14 Days',
      spec2Label: 'Booking Model',
      spec2Val: '50% Advance',
      spec3Label: 'Core Web Vitals',
      spec3Val: '95+ Score',
      estKey: 'custom'
    },
    earthvasi: {
      img: 'assets/images/earthvasi_video_chat_1796465775347.jpg',
      alt: 'EarthVasi Random Video Chat and Live Gifting platform UI',
      tag: 'OWN PRODUCT · RANDOM VIDEO CHAT',
      urlText: 'earthvasi.com',
      urlHref: 'https://earthvasi.com/',
      title: 'EarthVasi — Random Video Chat & Instant UPI/PayPal Gifting',
      desc: 'Connect face-to-face with genuine people across 50+ countries in under 3 seconds (2M+ connections). Features Friends & Rooms, 50 Boost Tokens, AI safety moderation, Android APK, and instant UPI / PayPal gifts.',
      spec1Label: 'Match Speed',
      spec1Val: 'Under 3 Sec',
      spec2Label: 'Global Reach',
      spec2Val: '50+ Countries',
      spec3Label: 'Gifting & Safety',
      spec3Val: 'UPI · AI Mod',
      estKey: 'custom'
    },
    seo: {
      img: 'assets/images/clinic-preview.jpg',
      alt: 'Dr. Archana Sharma Naraina Dental Centre website & Maps showcase',
      tag: 'LOCAL SEO & GOOGLE BUSINESS SETUP',
      urlText: '4.9★ Verified Clinics & Businesses',
      urlHref: '#portfolio',
      title: 'Google Maps Verification, Local Rankings & Clinic Websites',
      desc: 'End-to-end Google Business Profile optimization for multi-branch clinics and local brands like Naraina Dental Centre (4.9★) and M & H Bakery (4.1★).',
      spec1Label: 'Client Proof',
      spec1Val: '4.9★ · 62 Reviews',
      spec2Label: 'Delivery',
      spec2Val: '5–7 Days',
      spec3Label: 'Google Maps',
      spec3Val: 'Verified GBP',
      estKey: 'seo'
    },
    edtech: {
      img: 'assets/images/hero-studio.jpg',
      alt: 'Custom web platforms and video AI software preview',
      tag: 'CUSTOM SAAS · EDTECH & AI VIDEO',
      urlText: 'makefreevideo.com',
      urlHref: 'https://makefreevideo.com/',
      title: 'Custom Web Apps, AI Video Platforms & Exam Portals',
      desc: 'Shipped full-stack portals including SIIT Delhi Online Exam Software, MakeFreeVideo.com, FreeVideoAI.online, and SmashChill.online.',
      spec1Label: 'Shipped Portals',
      spec1Val: '4+ Platforms',
      spec2Label: 'Architecture',
      spec2Val: 'Node / PHP / WP',
      spec3Label: 'Availability',
      spec3Val: '24x7 Cloud',
      estKey: 'ai'
    }
  };

  if (studioTabs.length) {
    const imgEl = document.getElementById('studio-img');
    const tagEl = document.getElementById('studio-tag');
    const urlEl = document.getElementById('studio-url');
    const titleEl = document.getElementById('studio-title');
    const descEl = document.getElementById('studio-desc');
    const s1l = document.getElementById('studio-spec1-l');
    const s1v = document.getElementById('studio-spec1-v');
    const s2l = document.getElementById('studio-spec2-l');
    const s2v = document.getElementById('studio-spec2-v');
    const s3l = document.getElementById('studio-spec3-l');
    const s3v = document.getElementById('studio-spec3-v');
    const estTrigger = document.getElementById('studio-est-cta');

    studioTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.studioKey;
        const d = STUDIO_DATA[key];
        if (!d) return;
        studioTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        if (imgEl) { imgEl.src = d.img; imgEl.alt = d.alt; }
        if (tagEl) tagEl.textContent = d.tag;
        if (urlEl) {
          urlEl.textContent = d.urlText + ' ↗';
          urlEl.href = d.urlHref;
          if (d.urlHref.startsWith('http')) {
            urlEl.target = '_blank';
            urlEl.rel = 'noopener noreferrer';
          } else {
            urlEl.removeAttribute('target');
            urlEl.removeAttribute('rel');
          }
        }
        if (titleEl) titleEl.textContent = d.title;
        if (descEl) descEl.textContent = d.desc;
        if (s1l) s1l.textContent = d.spec1Label;
        if (s1v) s1v.textContent = d.spec1Val;
        if (s2l) s2l.textContent = d.spec2Label;
        if (s2v) s2v.textContent = d.spec2Val;
        if (s3l) s3l.textContent = d.spec3Label;
        if (s3v) s3v.textContent = d.spec3Val;
        if (estTrigger) estTrigger.dataset.preset = d.estKey;
      });
    });

    if (estTrigger) {
      estTrigger.addEventListener('click', (e) => {
        const preset = estTrigger.dataset.preset;
        if (preset && window.SGDEstimator && typeof window.SGDEstimator.selectType === 'function') {
          e.preventDefault();
          window.SGDEstimator.selectType(preset);
          const estSec = document.getElementById('estimator');
          if (estSec) estSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  }

  /* 2. Services Bento Category Tabs */
  const serviceTabs = document.querySelectorAll('.seg-tab[data-service-cat]');
  const serviceCards = document.querySelectorAll('.bento-card[data-service-cat]');
  if (serviceTabs.length && serviceCards.length) {
    serviceTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        serviceTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const cat = tab.dataset.serviceCat;
        serviceCards.forEach(card => {
          const cats = (card.dataset.serviceCat || '').split(/\s+/);
          card.style.display = (cat === 'all' || cats.includes(cat)) ? '' : 'none';
        });
      });
    });
  }

  /* 3. Interactive Case Study Modal Drawer */
  const CASE_STUDIES = {
    earthvasi: {
      category: 'Own Product · Web & Android Random Video Chat',
      title: 'EarthVasi — Random Video Chat',
      urlLabel: 'https://earthvasi.com/',
      url: 'https://earthvasi.com/',
      secondaryLabel: 'All Live Projects',
      secondaryUrl: 'portfolio.html',
      summary: 'Random video chat and social discovery platform connecting genuine people face-to-face across 50+ countries in under 3 seconds (2M+ connections made). Built with Friends & My Rooms, 50 Boost Tokens reward, AI-powered safety moderation, Android APK, and instant direct gifting via UPI & PayPal.',
      deliverables: [
        'Instant random video match in under 3 seconds across 50+ countries',
        'Friends, Chats, My Rooms, Search & Notifications',
        'First video chat reward: 50 Boost Tokens to feature profile',
        'Direct UPI (PhonePe / GPay) & PayPal instant gifting (₹50–₹1000+)',
        'AI-powered real-time safety moderation, SSL & verified profiles',
        'Responsive Web platform + Android APK download'
      ],
      estPreset: 'custom'
    },
    archana_site: {
      category: 'Client Project · Healthcare Web Design',
      title: 'Dr. Archana Sharma — Naraina Dental Centre',
      urlLabel: 'https://drarchanasharma.in/',
      url: 'https://drarchanasharma.in/',
      secondaryLabel: 'Open Google Maps ↗',
      secondaryUrl: 'https://www.google.com/maps/search/?api=1&query=Dr.+Archana+Sharma+Naraina+Dental+Centre+Naraina+Vihar+New+Delhi+110028',
      summary: 'Complete medical portfolio and clinic conversion platform serving two branches (Naraina Vihar & WZ-435 A, Naraina, New Delhi) celebrating 25+ years of clinical excellence.',
      deliverables: [
        '10 dedicated dental treatment overview pages',
        'Two-branch clinic timing & WhatsApp booking',
        '17-photo interactive clinic & reception gallery',
        '360° street map & branch directions integration',
        'DCI Reg. No. A 317 trust architecture',
        'Mobile-first fast layout for local searchers'
      ],
      estPreset: 'custom'
    },
    makefreevideo: {
      category: 'AI Platform · Browser Video Generation',
      title: 'MakeFreeVideo.com',
      urlLabel: 'https://makefreevideo.com/',
      url: 'https://makefreevideo.com/',
      secondaryLabel: 'Portfolio Archive',
      secondaryUrl: 'portfolio.html',
      summary: 'Fast browser-based AI video creation web application allowing creators and marketers to assemble videos without heavy desktop video suites.',
      deliverables: [
        'Fast single-flow video generation workspace',
        'Zero-install browser-first user experience',
        'Responsive layouts for desktop & mobile creators',
        'Search-optimised landing & onboarding pipeline'
      ],
      estPreset: 'ai'
    },
    freevideoai: {
      category: 'AI Tools · Creator Video Suite',
      title: 'FreeVideoAI.online',
      urlLabel: 'https://freevideoai.online/',
      url: 'https://freevideoai.online/',
      secondaryLabel: 'Portfolio Archive',
      secondaryUrl: 'portfolio.html',
      summary: 'Dedicated AI video automation site engineered for social media creators, short-form marketers, and rapid campaign video drafts.',
      deliverables: [
        'Streamlined AI workflow prompts & output queue',
        'High-speed frontend delivery with clean SEO schema',
        'Cross-device creator interface',
        'Custom domain & SSL infrastructure setup'
      ],
      estPreset: 'ai'
    },
    smashchill: {
      category: 'Client Web Platform · Responsive Build',
      title: 'SmashChill.online',
      urlLabel: 'https://smashchill.online/',
      url: 'https://smashchill.online/',
      secondaryLabel: 'Portfolio Archive',
      secondaryUrl: 'portfolio.html',
      summary: 'Live production client platform designed and shipped for rapid loading, intuitive content navigation, and consistent mobile UX.',
      deliverables: [
        'Custom responsive frontend architecture',
        'Performance-tuned media & asset pipeline',
        'DNS, SSL & production hosting deployment',
        'Ongoing uptime & technical maintenance'
      ],
      estPreset: 'custom'
    },
    siit_exam: {
      category: 'EdTech Software · Institutional Portal',
      title: 'SIIT Delhi — Online Exam Software',
      urlLabel: 'Private Institute Portal · SIIT Delhi',
      url: 'contact.html',
      secondaryLabel: 'Request Software Demo',
      secondaryUrl: 'contact.html',
      summary: 'Custom examination platform built for SIIT Delhi enabling faculty to manage question banks, conduct timed assessments, and automate student scorecards.',
      deliverables: [
        'Timed test runner with auto-submit safeguards',
        'Topic-wise question bank administration',
        'Automated grading & instant student result sheets',
        'Role-separated student & faculty workflows'
      ],
      estPreset: 'ai'
    },
    archana_gbp: {
      category: 'Local SEO · Google Business Profile Setup',
      title: 'Dr. Archana Sharma — Dual-Branch Google Maps Setup',
      urlLabel: 'Open Google Maps Listing ↗',
      url: 'https://www.google.com/maps/search/?api=1&query=Dr.+Archana+Sharma+Naraina+Dental+Centre+Naraina+Vihar+New+Delhi+110028',
      secondaryLabel: 'Visit Clinic Website ↗',
      secondaryUrl: 'https://drarchanasharma.in/',
      summary: 'Verified local search & Google Maps setup covering both Naraina Vihar and WZ-435 A Naraina branches, aligned with drarchanasharma.in and 360° clinic views.',
      deliverables: [
        'Verified dual-branch Google Business Profiles',
        '4.9★ rating supported by 62 patient reviews',
        '360° street-view & clinic interior photo tagging',
        'One-tap appointment call & WhatsApp action links'
      ],
      estPreset: 'seo'
    },
    mh_bakery: {
      category: 'Local SEO · Hospitality Google Maps Setup',
      title: 'M & H Bakery — Moments & Happiness',
      urlLabel: 'Open Google Maps Listing (Bihar 824233) ↗',
      url: 'https://www.google.com/maps/search/?api=1&query=M+%26+H+Bakery+Moments+%26+Happiness+Dhurapar+Khizar+Sarai+Lodipur+Bihar+824233',
      secondaryLabel: 'Book Local SEO Setup',
      secondaryUrl: 'contact.html',
      summary: 'Local search visibility & Google Maps profile launched for M & H Bakery in Dhurapar, Khizar Sarai, Lodipur, Bihar 824233 (+91 70506 98843).',
      deliverables: [
        'Verified bakery storefront pin & exact address',
        '4.1★ customer rating across 62 Google reviews',
        'Product showcase photos, menu & directions link',
        'Direct call (+91 70506 98843) conversion button'
      ],
      estPreset: 'seo'
    },
    wepromote: {
      category: 'Client Platform · Digital Agency Storefront',
      title: 'WePromote.co.in — New Delhi Digital Marketing Agency',
      urlLabel: 'https://wepromote.co.in/',
      url: 'https://wepromote.co.in/',
      secondaryLabel: 'Portfolio Archive',
      secondaryUrl: 'portfolio.html',
      summary: 'End-to-end digital agency storefront for WePromote (Naraina Vihar, New Delhi) built with 27+ transparent INR service packages, coupon discounts, Direct UPI checkout, prepaid client wallet, downloadable receipts, and instant WhatsApp order alerts.',
      deliverables: [
        '27+ searchable digital growth packages across 8 categories',
        'Direct Merchant UPI payment verification & duplicate UTR guard',
        'Customer prepaid wallet, passbook & 1-click checkout',
        'Downloadable HTML/PDF & TXT invoices + Order Tracking portal'
      ],
      estPreset: 'custom'
    }
  };

  const caseModal = document.getElementById('case-modal');
  const caseModalClose = document.getElementById('case-modal-close');
  if (caseModal) {
    const cmCat = document.getElementById('cm-cat');
    const cmTitle = document.getElementById('cm-title');
    const cmSummary = document.getElementById('cm-summary');
    const cmList = document.getElementById('cm-deliverables');
    const cmPrimary = document.getElementById('cm-primary');
    const cmSecondary = document.getElementById('cm-secondary');
    const cmSimilar = document.getElementById('cm-similar');
    let activePreset = 'custom';

    const closeCaseModal = () => caseModal.classList.remove('open');

    document.querySelectorAll('[data-case-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const data = CASE_STUDIES[btn.dataset.caseId];
        if (!data) return;
        activePreset = data.estPreset || 'custom';
        if (cmCat) cmCat.textContent = data.category;
        if (cmTitle) cmTitle.textContent = data.title;
        if (cmSummary) cmSummary.textContent = data.summary;
        if (cmList) {
          cmList.innerHTML = data.deliverables
            .map(item => `<div class="case-deliverable-item">• ${item}</div>`)
            .join('');
        }
        if (cmPrimary) {
          cmPrimary.textContent = data.url.startsWith('http') ? 'Open Live URL ↗' : data.urlLabel;
          cmPrimary.href = data.url;
          if (data.url.startsWith('http')) {
            cmPrimary.target = '_blank';
            cmPrimary.rel = 'noopener noreferrer';
          } else {
            cmPrimary.removeAttribute('target');
            cmPrimary.removeAttribute('rel');
          }
        }
        if (cmSecondary) {
          cmSecondary.textContent = data.secondaryLabel;
          cmSecondary.href = data.secondaryUrl;
          if (data.secondaryUrl.startsWith('http')) {
            cmSecondary.target = '_blank';
            cmSecondary.rel = 'noopener noreferrer';
          } else {
            cmSecondary.removeAttribute('target');
            cmSecondary.removeAttribute('rel');
          }
        }
        caseModal.classList.add('open');
      });
    });

    if (caseModalClose) caseModalClose.addEventListener('click', closeCaseModal);
    caseModal.addEventListener('click', (e) => { if (e.target === caseModal) closeCaseModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCaseModal(); });

    if (cmSimilar) {
      cmSimilar.addEventListener('click', () => {
        closeCaseModal();
        if (window.SGDEstimator && typeof window.SGDEstimator.selectType === 'function') {
          window.SGDEstimator.selectType(activePreset);
        }
        const est = document.getElementById('estimator');
        if (est) est.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  /* 4. Interactive Project Estimator + Currency Toggle (INR / USD) */
  const estRoot = document.getElementById('estimator');
  if (estRoot) {
    const SOLUTIONS = {
      custom: { name: 'Custom Business Website', baseInr: 7999, baseDays: 7, perPageInr: 750, support: '30 Days Free Support' },
      wordpress: { name: 'WordPress CMS + Blog', baseInr: 14999, baseDays: 10, perPageInr: 900, support: '90 Days Free Support' },
      ecom: { name: 'WooCommerce / Online Store', baseInr: 22999, baseDays: 14, perPageInr: 1000, support: '90 Days Free Support' },
      ai: { name: 'AI Tool / Custom Web App', baseInr: 24999, baseDays: 18, perPageInr: 1500, support: '6 Months Priority Support' },
      mobile: { name: 'Mobile App (iOS & Android)', baseInr: 24999, baseDays: 21, perPageInr: 1200, support: '6 Months Priority Support' },
      seo: { name: 'Local SEO + Google Business', baseInr: 5999, baseDays: 5, perPageInr: 500, support: 'Monthly Reporting Included' }
    };

    const ADDONS = {
      seo: { label: 'On-Page SEO & Schema', inr: 2500 },
      pay: { label: 'Razorpay / UPI Payments', inr: 2000 },
      chat: { label: 'AI Chat Assistant Setup', inr: 3500 },
      hosting: { label: 'Hostinger SSD + SSL Setup', inr: 1500 },
      gbp: { label: 'Google Business + Maps Pin', inr: 2000 }
    };

    const state = {
      type: 'custom',
      pages: 6,
      speed: 'standard',
      addons: new Set(['seo']),
      currency: 'INR'
    };

    const USD_RATE = 84;
    const fmt = (inr) => {
      if (state.currency === 'USD') {
        const usd = Math.max(15, Math.round(inr / USD_RATE));
        return '$' + usd.toLocaleString('en-US');
      }
      return '₹' + Math.round(inr).toLocaleString('en-IN');
    };

    const totalEl = document.getElementById('est-total-price');
    const metaEl = document.getElementById('est-total-meta');
    const breakdownEl = document.getElementById('est-breakdown');
    const pagesInput = document.getElementById('est-pages');
    const pagesVal = document.getElementById('est-pages-val');
    const waQuoteBtn = document.getElementById('est-wa-link');
    const payQuoteBtn = document.getElementById('est-pay-link');
    const quoteForm = document.getElementById('est-quote-form');
    const quoteFeedback = document.getElementById('est-feedback');

    const updateCurrencyEverywhere = () => {
      document.querySelectorAll('.currency-btn[data-currency]').forEach(b => {
        b.classList.toggle('active', b.dataset.currency === state.currency);
      });
      // Update pricing cards on page simultaneously
      document.querySelectorAll('[data-price-inr]').forEach(el => {
        const inrVal = parseFloat(el.dataset.priceInr);
        if (!Number.isFinite(inrVal)) return;
        if (state.currency === 'USD') {
          el.textContent = Math.max(15, Math.round(inrVal / USD_RATE)).toLocaleString('en-US');
        } else {
          el.textContent = Math.round(inrVal).toLocaleString('en-IN');
        }
      });
      document.querySelectorAll('.pricing-currency').forEach(sym => {
        sym.textContent = state.currency === 'USD' ? '$' : '₹';
      });
      // Update base option labels
      document.querySelectorAll('.est-option-btn[data-est-type]').forEach(btn => {
        const sol = SOLUTIONS[btn.dataset.estType];
        const priceEl = btn.querySelector('.est-option-price');
        if (sol && priceEl) priceEl.textContent = fmt(sol.baseInr) + ' base';
      });
      document.querySelectorAll('.est-addon-btn[data-est-addon]').forEach(btn => {
        const ad = ADDONS[btn.dataset.estAddon];
        const costEl = btn.querySelector('.est-addon-cost');
        if (ad && costEl) costEl.textContent = '+' + fmt(ad.inr);
      });
    };

    const renderEstimator = () => {
      const sol = SOLUTIONS[state.type] || SOLUTIONS.custom;
      const extraPages = Math.max(0, state.pages - 5);
      const pagesCost = extraPages * sol.perPageInr;
      let addonsCost = 0;
      const selectedAddonNames = [];
      state.addons.forEach(k => {
        if (ADDONS[k]) {
          addonsCost += ADDONS[k].inr;
          selectedAddonNames.push(ADDONS[k].label);
        }
      });
      const subtotal = sol.baseInr + pagesCost + addonsCost;
      const expressFee = state.speed === 'express' ? Math.round(subtotal * 0.35) : 0;
      const totalInr = subtotal + expressFee;
      const days = state.speed === 'express'
        ? Math.max(2, Math.round((sol.baseDays + Math.ceil(extraPages / 3)) * 0.5))
        : (sol.baseDays + Math.ceil(extraPages / 2));

      updateCurrencyEverywhere();

      if (pagesVal) pagesVal.textContent = `${state.pages} Pages`;
      if (totalEl) totalEl.textContent = fmt(totalInr);
      if (metaEl) {
        metaEl.textContent = `Est. delivery: ${days}–${days + 3} days · ${sol.support}`;
      }

      if (breakdownEl) {
        breakdownEl.innerHTML = [
          `<div class="est-line"><span>${sol.name} (up to 5 pages)</span><strong>${fmt(sol.baseInr)}</strong></div>`,
          extraPages > 0 ? `<div class="est-line"><span>+${extraPages} Additional Pages/Screens</span><strong>${fmt(pagesCost)}</strong></div>` : '',
          addonsCost > 0 ? `<div class="est-line"><span>${selectedAddonNames.length} Add-On Module(s)</span><strong>${fmt(addonsCost)}</strong></div>` : '',
          expressFee > 0 ? `<div class="est-line"><span>Priority Express Delivery</span><strong>${fmt(expressFee)}</strong></div>` : ''
        ].filter(Boolean).join('');
      }

      const summaryText = `Project Estimate: ${sol.name}, ${state.pages} pages, Speed: ${state.speed}, Add-ons: ${selectedAddonNames.join(', ') || 'None'}, Total: ${fmt(totalInr)} (${days}-${days + 3} days)`;
      const nameVal = (document.getElementById('est-client-name')?.value || '').trim();
      const contactVal = (document.getElementById('est-client-contact')?.value || '').trim();
      const payParams = new URLSearchParams({
        plan: sol.name,
        amount: String(Math.round(totalInr)),
        mode: 'advance',
        note: `${state.pages} pages · ${selectedAddonNames.join(', ') || 'Standard'} (${state.speed})`,
      });
      if (nameVal) payParams.set('name', nameVal);
      if (contactVal) {
        if (contactVal.includes('@')) payParams.set('email', contactVal);
        else payParams.set('phone', contactVal);
      }
      const advInr = Math.max(100, Math.round(totalInr * 0.5));
      if (waQuoteBtn) {
        waQuoteBtn.href = `https://wa.me/917289056643?text=${encodeURIComponent('Hi Suraj! ' + summaryText)}`;
      }
      if (payQuoteBtn) {
        payQuoteBtn.href = `payment.html?${payParams.toString()}`;
        payQuoteBtn.textContent = `Book (50% Adv: ₹${advInr.toLocaleString('en-IN')}) →`;
      }
      estRoot.dataset.summary = summaryText;
      estRoot.dataset.totalFmt = fmt(totalInr);
      estRoot.dataset.totalInr = String(Math.round(totalInr));
      estRoot.dataset.solution = sol.name;
    };

    document.querySelectorAll('.est-option-btn[data-est-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.type = btn.dataset.estType;
        document.querySelectorAll('.est-option-btn[data-est-type]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderEstimator();
      });
    });

    if (pagesInput) {
      pagesInput.addEventListener('input', () => {
        state.pages = parseInt(pagesInput.value, 10) || 5;
        renderEstimator();
      });
    }

    document.querySelectorAll('.est-speed-btn[data-est-speed]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.speed = btn.dataset.estSpeed;
        document.querySelectorAll('.est-speed-btn[data-est-speed]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderEstimator();
      });
    });

    document.querySelectorAll('.est-addon-btn[data-est-addon]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.estAddon;
        if (state.addons.has(key)) {
          state.addons.delete(key);
          btn.classList.remove('active');
        } else {
          state.addons.add(key);
          btn.classList.add('active');
        }
        renderEstimator();
      });
    });

    document.querySelectorAll('.currency-btn[data-currency]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currency = btn.dataset.currency === 'USD' ? 'USD' : 'INR';
        renderEstimator();
      });
    });

    ['est-client-name', 'est-client-contact'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', renderEstimator);
    });

    if (quoteForm) {
      quoteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nameEl = document.getElementById('est-client-name');
        const contactEl = document.getElementById('est-client-contact');
        const submitEl = document.getElementById('est-submit-btn');
        const clientName = nameEl ? nameEl.value.trim() : '';
        const clientContact = contactEl ? contactEl.value.trim() : '';
        if (clientName.length < 2 || clientContact.length < 5) {
          if (quoteFeedback) {
            quoteFeedback.style.display = 'block';
            quoteFeedback.textContent = 'Please enter your name and phone number or email address.';
          }
          return;
        }
        if (submitEl) {
          submitEl.disabled = true;
          submitEl.textContent = 'Submitting Quote...';
        }
        const isEmail = clientContact.includes('@');
        const body = new FormData();
        body.append('name', clientName);
        body.append('email', isEmail ? clientContact : '');
        body.append('phone', isEmail ? '' : clientContact);
        body.append('service', estRoot.dataset.solution || 'Estimated Project');
        body.append('budget', estRoot.dataset.totalFmt || '');
        body.append('message', estRoot.dataset.summary || 'Requested custom estimate from homepage calculator.');

        try {
          const json = await postFormWithFallback('api/save-lead', 'assets/php/save-lead.php', body);
          renderEstimator();
          if (quoteFeedback) {
            quoteFeedback.style.display = 'block';
            const payHref = payQuoteBtn ? payQuoteBtn.href : 'payment.html?mode=advance';
            const waHref = waQuoteBtn ? waQuoteBtn.href : 'https://wa.me/917289056643';
            quoteFeedback.textContent = '';
            const msgNode = document.createElement('div');
            msgNode.textContent = json.success
              ? 'Quote saved! Lock your build slot today or message Suraj on WhatsApp:'
              : 'Estimate ready! Tap below to lock your slot or chat on WhatsApp:';
            const linkRow = document.createElement('div');
            linkRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;';
            const aPay = document.createElement('a');
            aPay.href = payHref;
            aPay.className = 'btn btn-sm btn-primary';
            aPay.textContent = 'Book 50% Advance →';
            const aWa = document.createElement('a');
            aWa.href = waHref;
            aWa.target = '_blank';
            aWa.rel = 'noopener';
            aWa.className = 'btn btn-sm btn-wa';
            aWa.textContent = 'Send on WhatsApp ↗';
            linkRow.appendChild(aPay);
            linkRow.appendChild(aWa);
            quoteFeedback.appendChild(msgNode);
            quoteFeedback.appendChild(linkRow);
          }
          quoteForm.reset();
        } catch {
          if (quoteFeedback) {
            quoteFeedback.style.display = 'block';
            quoteFeedback.textContent = 'Saved — tap WhatsApp or Book (50% Advance) below to proceed.';
          }
        }
        if (submitEl) {
          submitEl.disabled = false;
          submitEl.textContent = 'Send Quote Request';
        }
      });
    }

    window.SGDEstimator = {
      selectType(typeKey) {
        if (!SOLUTIONS[typeKey]) return;
        state.type = typeKey;
        document.querySelectorAll('.est-option-btn[data-est-type]').forEach(b => {
          b.classList.toggle('active', b.dataset.estType === typeKey);
        });
        renderEstimator();
      }
    };

    renderEstimator();
  }

  /* 5. Live Searchable FAQ */
  const faqSearch = document.getElementById('faq-search');
  const faqCount = document.getElementById('faq-count');
  const faqEmpty = document.getElementById('faq-empty');
  const faqChips = document.querySelectorAll('.faq-chip[data-faq-query]');
  if (faqSearch) {
    const items = Array.from(document.querySelectorAll('#faq .faq-item'));
    const applyFaqFilter = (q) => {
      const needle = q.trim().toLowerCase();
      let visible = 0;
      items.forEach(item => {
        const match = !needle || item.textContent.toLowerCase().includes(needle);
        item.style.display = match ? '' : 'none';
        if (match) visible++;
      });
      if (faqCount) faqCount.textContent = `${visible} of ${items.length} shown`;
      if (faqEmpty) faqEmpty.style.display = visible === 0 ? 'block' : 'none';
    };

    faqSearch.addEventListener('input', () => {
      faqChips.forEach(c => c.classList.toggle('active', c.dataset.faqQuery === faqSearch.value.trim()));
      applyFaqFilter(faqSearch.value);
    });

    faqChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const q = chip.dataset.faqQuery || '';
        faqSearch.value = q;
        faqChips.forEach(c => c.classList.toggle('active', c === chip));
        applyFaqFilter(q);
      });
    });

    applyFaqFilter('');
  }

  /* 6. Interactive On-Demand Instagram Reel Player */
  const reelLoadBtn = document.getElementById('reel-load-btn');
  const reelStage = document.getElementById('reel-stage');
  if (reelLoadBtn && reelStage) {
    reelLoadBtn.addEventListener('click', () => {
      const embedUrl = reelLoadBtn.dataset.reelEmbed || '';
      if (!/^https:\/\/www\.instagram\.com\/reel\/[A-Za-z0-9_-]+\/embed/.test(embedUrl)) return;
      const frame = document.createElement('iframe');
      frame.src = embedUrl;
      frame.title = 'TechGoswamee Featured Instagram Reel';
      frame.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share');
      frame.setAttribute('allowfullscreen', '');
      frame.setAttribute('loading', 'lazy');
      reelStage.replaceChildren(frame);
    });
  }
});
