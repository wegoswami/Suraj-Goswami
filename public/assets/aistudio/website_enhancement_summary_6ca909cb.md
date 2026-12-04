# Complete Website Enhancement Summary & Blueprint

Use this document as a ready-to-reuse specification and prompt guide to upgrade another website with the exact architecture, design quality, direct UPI payments, prepaid wallet, downloadable receipts, WhatsApp order alerts, SEO, and security controls built into **WePromote (`wepromote.co.in`)**.

---

## 1. Visual Design & Brand System
- **Palette & Surfaces**:
  - Page canvas: `#FAFAFA` (`bg-[#FAFAFA]`), pure white cards (`#FFFFFF`) with crisp `1px` `zinc-200` borders.
  - Primary dark ink: `#09090B` (`zinc-950`) for headlines/headers; `#52525B` (`zinc-600`) for body copy.
  - Primary interactive accent: `#1D4ED8` (`blue-700`) for primary CTAs and active states.
  - Confirmation & WhatsApp accent: `#059669` (`emerald-600`).
- **Typography**:
  - Display Headings: **Bricolage Grotesque** (`font-display`, bold, tight tracking).
  - Body UI: **Plus Jakarta Sans**.
  - Prices, Order IDs, UTRs & Phone Numbers: **JetBrains Mono** with `tabular-nums`.
- **Brand Consistency**:
  - Custom brand logo placed across Navbar, Browser Favicon (`rel="icon"`, `shortcut icon`, `apple-touch-icon`), OpenGraph / Twitter image metadata, Cart Drawer, Wallet Modal, Order Lookup Modal, Merchant Desk Modal, and Footer.

---

## 2. Core Storefront & Conversion Features
1. **Top Promo Bar & Sticky Navigation**:
   - Dismissible top offer bar with 1-click coupon activation (`FIRST100` for `10%` instant discount).
   - Sticky navbar featuring Brand Logo, section navigation, live **Wallet Balance** button, **Cart Counter**, and **Track Order** access.
2. **Hero & Quick-Action Layout**:
   - Clear value proposition headline, key agency metrics (`20+ Years Expertise`, `500+ Clients`, `Instant UPI & Wallet`), and direct jump CTA to the package catalog.
3. **Interactive Service Catalog (27 Packages · 8 Categories)**:
   - Category filter tabs (`All`, `Instagram`, `Social Media`, `Google Pack`, `WhatsApp`, `Website Design`, `SEO`, `Marketplace Review`, `Other`) + instant live search.
   - **Package Variant & Custom Target Modal**: Each package supports multiple pricing tiers/quantities plus a target link/handle input (e.g., Instagram reel URL, website domain, Google Maps link) before adding to cart.
4. **Slide-Over Cart Drawer & Persistent Storage**:
   - Quantity increment/decrement, item removal, coupon apply/remove, real-time subtotal/discount/payable summary, persisted automatically in `localStorage`.
5. **Bilingual Language Switcher (`English` / `हिन्दी`)**:
   - Instant EN/HI toggle in footer persisted in `localStorage`.
6. **Social Proof, Portfolio Reels, Insights & Policies**:
   - **Embedded Instagram Showcase**: Grid of live embedded Instagram Reels/Posts linked directly to matching packages.
   - **Client Reviews & Industry Partner Grid**: Verified ratings, client roster, and industry sector breakdown.
   - **Editorial Insights Blog**: Long-form expandable SEO articles with direct package cross-links.
   - **Structured Info & Policy Modals**: `About Us`, `CEO & Founder`, `Privacy Policy`, `Terms & Conditions`, `Refund Policy`, `Careers`, and `Training`.

---

## 3. 100% Direct UPI Payment Gateway (No Third-Party Aggregator)
- **Zero Gateway Fees / No Razorpay**: Direct Merchant UPI (`VPA@bank`) integration.
- **Unified `<UpiPaymentGateway>` Component**: Reused consistently across both **Order Checkout** and **Wallet Top-Up**.
- **Live QR Code & Mobile UPI App Deep Link**:
  - Generates standard `upi://pay?pa=...&pn=...&am=...&tr=...&tn=...&cu=INR` link and scannable QR code.
  - One-tap mobile app launch (GPay, PhonePe, Paytm, BHIM).
- **Auto-Detection + Returning Tab Check**:
  - Background polling every 3 seconds + instant status re-check on `visibilitychange` and window `focus` when the user returns from their UPI app.
- **UTR / Reference Verification**:
  - Accepts 12-digit UTR/reference numbers with format validation and server-side **Duplicate UTR Rejection** (`usedUtrRegistry`) so the same UTR cannot be reused across orders or wallet recharges.

---

## 4. Prepaid Customer Wallet (No Minimum Limit)
- **Account Authentication**:
  - Register or unlock via 10-digit Indian mobile number + 4–12 character Wallet PIN.
  - PINs hashed server-side using `crypto.scrypt` + per-account random 16-byte salt.
  - Session Bearer token signed via HMAC-SHA256 and kept **strictly in React memory** (never `localStorage`).
- **Flexible Top-Ups (Zero Minimum Amount)**:
  - Customers can add **any amount `> ₹0` up to `₹1,00,000`** using the exact same UPI QR/deep-link gateway (`WTU-xxxxxx` session).
- **1-Click Instant Checkout**:
  - Customers with sufficient wallet balance can pay in one click (`POST /api/wallet/pay-order`), instantly deducting balance, recording a passbook transaction, generating an order receipt, and notifying the owner.
- **Live Passbook Ledger**:
  - Displays current balance, all credit/debit entries with timestamps & reference IDs, and pending/approved top-up status.

---

## 5. Downloadable Customer Receipts & Instant Owner WhatsApp Alerts
1. **Customer Downloadable Receipts (Available Immediately & in Order History)**:
   - **Official Printable Receipt (`.html` / Save as PDF)**: Branded invoice card with XSS-safe escaped values, Order ID, timestamp, status badge, customer & business details, itemized package table, `FIRST100` savings, UPI ID / UTR, and a built-in **Print / Save as PDF** button.
   - **Plain Text Receipt (`.txt`)**: Lightweight itemized text receipt download.
   - Accessible both right after checkout (`CartDrawer`) and anytime later inside **Track & View Orders** (`OrderLookupModal`).
2. **Zero-Config Owner WhatsApp Alerts (`+91 7303066575`)**:
   - Every new order, UTR submission, and wallet purchase is automatically logged to the backend **Owner Alert Feed** (`POST /api/orders/notify-owner`) and generates a pre-formatted `https://wa.me/917303066575?text=...` message containing Order ID, customer name/phone/email, packages, total, payment mode, and UTR.
   - Receipt screen automatically launches the pre-filled WhatsApp alert and includes a fallback green **Send Order on WhatsApp** button plus **Copy Order Summary**.

---

## 6. Passcode-Protected Merchant Desk (`MerchantDeskModal`)
- **First-Run Setup or Environment Passcode**:
  - Supports `MERCHANT_ADMIN_PASSCODE` env secret or secure one-time passcode bootstrap (`scrypt` + HMAC Bearer token).
- **4 Real-Time Management Tabs (Auto-Refreshes Every 6s)**:
  1. **Orders**: View pending/UTR-submitted/paid orders and approve UPI payments in 1 click (which immediately updates the customer's waiting checkout screen).
  2. **Wallet Top-Ups**: Verify incoming top-up UTRs and credit customer wallets live.
  3. **Wallets**: Inspect registered customer wallets and perform manual offline/promotional wallet credits.
  4. **Owner WhatsApp Feed**: Live chronological log of every incoming order alert with formatted summary and 1-click **Open on WhatsApp** action.

---

## 7. Security Architecture Checklist
- **Server-Authoritative Pricing**: Totals, coupons (`FIRST100`), and variant prices are calculated strictly on the backend (`computeServerOrderTotals`); any client-supplied price is ignored.
- **Rate Limiting**: Per-IP sliding-window rate limits applied across payment session creation, UTR confirmation, wallet auth, wallet top-ups, wallet checkout, admin auth, and owner alert endpoints.
- **Cryptographic Hygiene**:
  - `crypto.scryptSync` + `crypto.timingSafeEqual` for all PINs, passcodes, and HMAC tokens.
  - Bearer tokens never written to browser storage.
- **Input & Output Safety**:
  - Strict regex validation on Order IDs (`WP-\d{6}`), Top-up IDs (`WTU-\d{6}`), phone numbers, emails, and UTR numbers.
  - All dynamic strings escaped (`escapeHtml`) before building downloadable HTML receipts.
- **iFrame-Safe Navigation**: Uses `<a target="_blank" rel="noopener noreferrer">` and Blob downloads instead of `window.open` or `window.alert`.

---

## 8. SEO, Schema.org & Clean Routing
- **Dynamic HTML & Meta Tags**: Canonical URL, `og:title`, `og:description`, `og:image`, `twitter:card`, and `Schema.org` (`ProfessionalService` + `WebSite` JSON-LD).
- **Crawler Endpoints**: Dynamic `/robots.txt` and `/sitemap.xml` served directly by Express.
- **SPA Deep-Link Routing**: Clean URLs (`/shop`, `/our-clients`, `/about-us`, `/ceo-founder`, `/privacy-policy`, `/term-and-condition`, `/refund-policy`, `/careers`, `/training`, `/wallet`, `/product/<slug>`, and article slugs) automatically scroll to or open the matching view.

---

## 9. Tech Stack Summary (To Replicate on Your Other Site)
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + `lucide-react` + `qrcode.react`.
- **Backend**: Express (`server.ts` mounting Vite middlewares in dev / static `dist` in production on port `3000`) + `tsx`.
- **Persistence Upgrade Tip for Multi-Restart Production**: If your other site needs data to survive server restarts, plug the backend Maps (`paymentSessions`, `walletAccounts`, `walletTopups`, `usedUtrRegistry`, `ownerWhatsAppAlerts`) into PostgreSQL/Cloud SQL or Firestore using the exact same API contracts.
