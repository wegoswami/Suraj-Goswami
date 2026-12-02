==============================================================
  SURAJ GOSWAMI DIGITAL — COMPLETE WEBSITE PACKAGE
  README & SETUP GUIDE
==============================================================
  Version: 1.0
  Created by: Suraj Goswami Digital
  Website: surajgoswami.pro
==============================================================

THANK YOU FOR YOUR WEBSITE PACKAGE!
This file will guide you through uploading and configuring
your website on Hostinger (or any web host) in under 1 hour.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 1 — UPLOAD TO HOSTINGER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Log in to your Hostinger account at hpanel.hostinger.com
2. Go to Websites → Manage → File Manager
3. Open the "public_html" folder
4. Click "Upload" → Upload the ZIP file → Extract it
   OR drag and drop ALL files from this folder into public_html
5. Make sure index.html is directly inside public_html
   (not inside a subfolder like public_html/sgd/)

Your website will be live at your domain immediately!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 2 — REQUIRED CUSTOMISATIONS (DO THESE FIRST!)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Search & Replace these placeholders across ALL HTML files:
(Use a text editor like VS Code or Notepad++ with Find & Replace)

  PLACEHOLDER                   →  REPLACE WITH
  ─────────────────────────────────────────────────────────
  surajgoswami.pro       →  youractualdomain.com
  917289056643                  →  Your WhatsApp number (e.g. 919876543210)
  hello@surajgoswami.pro →  your@email.com
  surajgoswami@yourdomain.com   →  your@email.com (in contact.php)
  G-7289056643                  →  Your Google Analytics ID
  ca-pub-7289056643XXXXXXX      →  Your AdSense publisher ID
  YOUR_VERIFICATION_CODE        →  Google Search Console code

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 3 — ENABLE PHP CONTACT FORM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Open: assets/php/contact.php
2. Change line: $to = 'surajgoswami@yourdomain.com';
   to your actual email address
3. Save and re-upload the file
4. Hostinger supports PHP out of the box — no extra setup needed!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 4 — GOOGLE ANALYTICS SETUP
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Go to analytics.google.com → Create account
2. Create property → Get your Measurement ID (G-7289056643)
3. In each HTML file, uncomment these lines in <head>:

   <!-- Google Analytics -->
   <script async src="https://www.googletagmanager.com/gtag/js?id=G-7289056643"></script>
   <script>
     window.dataLayer = window.dataLayer || [];
     function gtag(){dataLayer.push(arguments);}
     gtag('js', new Date());
     gtag('config', 'G-7289056643');
   </script>

4. Replace G-7289056643 with your actual ID

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 5 — GOOGLE ADSENSE SETUP
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Apply at adsense.google.com (requires 15-20 quality articles)
2. Once approved, get your publisher ID (ca-pub-7289056643XXXXXXX)
3. In each HTML file, uncomment:
   <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7289056643XXXXXXX" crossorigin="anonymous"></script>

4. Replace ad placeholder divs with your actual AdSense code:
   <!-- BEFORE (placeholder): -->
   <div class="ad-unit ad-banner"></div>
   
   <!-- AFTER (real AdSense): -->
   <ins class="adsbygoogle"
        style="display:block"
        data-ad-client="ca-pub-7289056643XXXXXXX"
        data-ad-slot="7289056643"
        data-ad-format="auto"
        data-full-width-responsive="true"></ins>
   <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>

AdSense Ad Slots in this website:
  - Header Banner (728x90)     → top of most pages
  - In-Content Ad (728x90)     → middle of homepage
  - Blog Top Ad (728x90)       → above blog content
  - Blog Middle Ad (336x280)   → middle of blog articles
  - Blog Bottom Ad (728x90)    → end of blog articles
  - Sidebar Ad (300x250)       → blog sidebar
  - Footer Ad (728x90)         → bottom of pages

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 6 — GOOGLE SEARCH CONSOLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Go to search.google.com/search-console
2. Add property → Enter your domain
3. Verify via HTML meta tag method
4. Add the verification meta tag to all HTML <head> sections:
   <meta name="google-site-verification" content="YOUR_CODE">
5. Submit your sitemap: https://yourdomain.com/sitemap.xml

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 7 — RAZORPAY PAYMENT INTEGRATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Sign up at razorpay.com → Get API keys
2. Replace the Razorpay button placeholder in contact.html
   with your actual Razorpay payment button code from the dashboard
3. Razorpay supports UPI, cards, net banking, wallets

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 8 — WHATSAPP INTEGRATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

All WhatsApp links use this format:
  https://wa.me/917289056643?text=Your%20Message

Replace 917289056643 with your number (country code + number)
Example: India +91 98765 43210 → 919876543210

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 9 — ADD YOUR PHOTO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Upload your professional photo to: assets/images/suraj-goswami.jpg
2. In about.html, replace the emoji placeholder:
   <!-- Replace this: -->
   <div class="about-img-placeholder">👨‍💻</div>
   
   <!-- With this: -->
   <img src="assets/images/suraj-goswami.jpg" alt="Suraj Goswami" 
        style="width:100%;border-radius:24px;object-fit:cover;">

3. For best results: 600x750px, JPG format, under 200KB

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 10 — CREATE YOUR OG IMAGE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create a 1200x630px image with:
  - Your name and tagline
  - Brand colours (Blue #2563EB, Purple #7C3AED)
  - Upload to: assets/images/og-image.jpg

This image appears when your site is shared on social media.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 11 — CREATE A FAVICON
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Create a 32x32px or 64x64px icon with your initials "SGD"
2. Use favicon.io (free) to generate all required sizes
3. Upload favicon.ico to: assets/images/favicon.ico

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FILE STRUCTURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/
├── index.html              (Homepage)
├── about.html              (About page)
├── services.html           (Services page)
├── portfolio.html          (Portfolio page)
├── pricing.html            (Pricing page)
├── ai-tools.html           (AI Tools page)
├── ready-made-websites.html (Ready-Made Sites)
├── blog.html               (Blog listing)
├── contact.html            (Contact page)
├── faq.html                (FAQ page)
├── privacy-policy.html     (Privacy Policy)
├── terms-and-conditions.html
├── disclaimer.html
├── refund-policy.html
├── 404.html                (Error page)
├── sitemap.xml             (Submit to Google Search Console)
├── robots.txt              (Search engine directives)
│
├── assets/
│   ├── css/
│   │   └── main.css        (All styles — Dark/Light mode)
│   ├── js/
│   │   └── main.js         (All JavaScript)
│   ├── php/
│   │   └── contact.php     (Contact form handler)
│   └── images/             (Add your images here)
│       ├── favicon.ico     (Create & add this)
│       ├── og-image.jpg    (Create & add this)
│       └── suraj-goswami.jpg (Add your photo)
│
└── blogs/                  (10 SEO blog posts)
    ├── how-to-rank-website-on-google.html
    ├── best-ai-tools-for-bloggers.html
    ├── how-to-earn-from-website-in-india.html
    ├── how-to-start-wordpress-blog-on-hostinger.html
    ├── website-design-tips-for-small-businesses.html
    ├── digital-marketing-strategy-for-indian-business.html
    ├── local-seo-guide-india.html
    ├── google-adsense-approval-guide-india.html
    ├── chatgpt-for-seo-content-writing.html
    └── best-website-builder-india-2025.html

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FEATURES INCLUDED
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ 18 HTML pages (all fully written)
✅ 10 SEO blog posts with full content
✅ Dark/Light mode toggle (preference saved)
✅ Sticky header with blur effect
✅ Mobile hamburger menu
✅ Floating WhatsApp button with tooltip
✅ Back-to-top button
✅ Scroll progress bar
✅ Reading progress bar (blog pages)
✅ Page loading animation
✅ Newsletter popup (30-second delay)
✅ Exit intent popup
✅ Cookie consent banner
✅ Sticky mobile CTA bar
✅ Portfolio filter (JavaScript)
✅ FAQ accordion
✅ Scroll-triggered animations
✅ Counter animation (hero stats)
✅ Blog search functionality
✅ Lazy image loading
✅ Contact form (PHP)
✅ AI Tools (Blog Title Generator, Meta Tag Generator, Word Counter, Slug Generator)
✅ Google AdSense placeholders (8 ad positions)
✅ Schema markup (LocalBusiness, Article, FAQ, Person)
✅ Open Graph + Twitter Card tags
✅ XML Sitemap
✅ robots.txt
✅ 404 page
✅ Razorpay button placeholder
✅ Social share buttons (blog)
✅ Table of Contents (blog)
✅ Author box (blog)
✅ Related posts (blog)
✅ Sidebar with popular posts, tags, newsletter

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ADDING NEW BLOG POSTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Copy any file from the /blogs/ folder
2. Rename it to your new post slug (e.g., my-new-post.html)
3. Update the title, meta description, canonical URL
4. Write your content inside the <div class="article-body"> section
5. Add your new post to blog.html listing page
6. Add the URL to sitemap.xml

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COLOUR CUSTOMISATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

All colours are defined as CSS variables at the top of main.css.
To change the primary colour, find and update:
  --primary: #2563EB;        (Blue)
  --secondary: #7C3AED;      (Purple)
  --accent: #06B6D4;         (Cyan)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
HOSTINGER-SPECIFIC NOTES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• PHP mail() is enabled on Hostinger — contact form works out of the box
• Free SSL is available in Hostinger dashboard → activate it
• Enable Cloudflare CDN in Hostinger for faster global loading
• Set up 404 error page in Hostinger → Advanced → Error Pages → point to 404.html
• Enable GZIP compression in Hostinger → Advanced → .htaccess

Recommended .htaccess additions (create in public_html):
  Options -Indexes
  ErrorDocument 404 /404.html
  <IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/html text/css application/javascript
  </IfModule>

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SEO QUICK-START CHECKLIST
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

□ Update all meta titles and descriptions with your keywords
□ Replace placeholder domain with your actual domain (canonical URLs)
□ Submit sitemap.xml to Google Search Console
□ Set up Google Analytics
□ Claim and optimise Google Business Profile
□ Add your actual location to LocalBusiness schema
□ Build 5+ backlinks in the first month
□ Publish 2 new blog posts per week
□ Apply for Google AdSense after 15-20 quality posts

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SUPPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Need help with setup, customisation, or have questions?

  📧 Email:    hello@surajgoswami.pro
  💬 WhatsApp: +91 72890 56643
  🌐 Website:  surajgoswami.pro

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  © 2025 Suraj Goswami Digital. All rights reserved.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
