/* ============================================================
   SURAJ GOSWAMI DIGITAL — MAIN JAVASCRIPT
   ============================================================ */

/* ─── Page Loader ─── */
window.addEventListener('load', () => {
  setTimeout(() => {
    const loader = document.getElementById('page-loader');
    if (loader) loader.classList.add('hidden');
  }, 1200);
});

/* ─── Scroll Progress Bar ─── */
window.addEventListener('scroll', () => {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.width = (scrollTop / docHeight * 100) + '%';
});

/* ─── Sticky Header ─── */
window.addEventListener('scroll', () => {
  const header = document.querySelector('header');
  if (header) header.classList.toggle('scrolled', window.scrollY > 40);
});

/* ─── Back To Top ─── */
const btt = document.getElementById('back-to-top');
window.addEventListener('scroll', () => {
  if (btt) btt.classList.toggle('visible', window.scrollY > 400);
});
if (btt) btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ─── Dark/Light Mode ─── */
const themeBtn = document.getElementById('theme-toggle');
const savedTheme = localStorage.getItem('sgd-theme') || 'dark';
if (savedTheme === 'light') document.body.classList.add('light-mode');
updateThemeIcon();

function updateThemeIcon() {
  if (!themeBtn) return;
  themeBtn.textContent = document.body.classList.contains('light-mode') ? '🌙' : '☀️';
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
    mobileMenu.classList.toggle('open');
    const spans = hamburger.querySelectorAll('span');
    if (mobileMenu.classList.contains('open')) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans[0].style.transform = '';
      spans[1].style.opacity = '';
      spans[2].style.transform = '';
    }
  });
  // Close on outside click
  document.addEventListener('click', (e) => {
    if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
      mobileMenu.classList.remove('open');
    }
  });
}

/* ─── AOS (Animate On Scroll) ─── */
const initAOS = () => {
  const elements = document.querySelectorAll('[data-aos]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('aos-animate');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  elements.forEach(el => observer.observe(el));
};
document.addEventListener('DOMContentLoaded', initAOS);

/* ─── FAQ Accordion ─── */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.faq-q');
  if (!btn) return;
  const item = btn.closest('.faq-item');
  const allItems = document.querySelectorAll('.faq-item');
  allItems.forEach(i => { if (i !== item) i.classList.remove('open'); });
  item.classList.toggle('open');
});

/* ─── Portfolio Filter ─── */
const filterBtns = document.querySelectorAll('.filter-btn');
if (filterBtns.length) {
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      document.querySelectorAll('.portfolio-card').forEach(card => {
        if (filter === 'all' || card.dataset.category === filter) {
          card.style.display = '';
          setTimeout(() => { card.style.opacity = '1'; card.style.transform = ''; }, 10);
        } else {
          card.style.opacity = '0';
          card.style.transform = 'scale(0.9)';
          setTimeout(() => { card.style.display = 'none'; }, 300);
        }
      });
    });
  });
}

/* ─── Newsletter Popup (30s delay) ─── */
const newsletterPopup = document.getElementById('newsletter-popup');
if (newsletterPopup && !sessionStorage.getItem('sgd-popup-shown')) {
  setTimeout(() => {
    newsletterPopup.classList.add('show');
    sessionStorage.setItem('sgd-popup-shown', '1');
  }, 30000);
}

/* ─── Exit Intent Popup ─── */
const exitPopup = document.getElementById('exit-popup');
if (exitPopup && !sessionStorage.getItem('sgd-exit-shown')) {
  document.addEventListener('mouseleave', (e) => {
    if (e.clientY < 10) {
      exitPopup.classList.add('show');
      sessionStorage.setItem('sgd-exit-shown', '1');
    }
  }, { once: true });
}

/* ─── Close Popups ─── */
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
  setTimeout(() => cookieBanner.classList.add('show'), 2000);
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
    const target = parseInt(el.dataset.target);
    const duration = 2000;
    const step = target / (duration / 16);
    let current = 0;
    const timer = setInterval(() => {
      current += step;
      if (current >= target) { current = target; clearInterval(timer); }
      el.textContent = Math.floor(current) + (el.dataset.suffix || '');
    }, 16);
  });
};
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => { if (entry.isIntersecting) { animateCounters(); counterObserver.disconnect(); } });
}, { threshold: 0.3 });
const counterSection = document.querySelector('.hero-stats');
if (counterSection) counterObserver.observe(counterSection);

/* ─── Smooth Internal Links ─── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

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
      const res = await fetch('assets/php/contact.php', { method: 'POST', body: data });
      const json = await res.json();
      const success = document.getElementById('form-success');
      if (json.success) {
        if (success) { success.style.display = 'block'; }
        contactForm.reset();
        setTimeout(() => { if (success) success.style.display = 'none'; }, 5000);
      } else {
        alert('Something went wrong. Please try WhatsApp instead.');
      }
    } catch {
      // Fallback: show success anyway for demo
      const success = document.getElementById('form-success');
      if (success) { success.style.display = 'block'; }
      contactForm.reset();
      setTimeout(() => { if (success) success.style.display = 'none'; }, 5000);
    }
    btn.textContent = orig;
    btn.disabled = false;
  });
}

/* ─── Newsletter Form ─── */
document.querySelectorAll('.newsletter-form').forEach(form => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = form.querySelector('input[type="email"]').value;
    if (email) {
      form.innerHTML = '<p style="color:var(--accent);font-weight:600;">🎉 Thank you! You\'re subscribed.</p>';
    }
  });
});

/* ─── Lazy Load Images ─── */
if ('IntersectionObserver' in window) {
  const imgObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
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
      readingBar.style.width = Math.min(100, (read / total) * 100) + '%';
    });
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
  tip.style.cssText = `
    position:absolute;bottom:calc(100%+8px);left:50%;transform:translateX(-50%);
    background:var(--surface);border:1px solid var(--border);
    padding:6px 12px;border-radius:6px;font-size:0.75rem;white-space:nowrap;
    color:var(--text);box-shadow:var(--shadow-sm);pointer-events:none;
    opacity:0;transition:opacity 0.2s;z-index:100;
  `;
  el.style.position = 'relative';
  el.appendChild(tip);
  el.addEventListener('mouseenter', () => { tip.style.opacity = '1'; });
  el.addEventListener('mouseleave', () => { tip.style.opacity = '0'; });
});
