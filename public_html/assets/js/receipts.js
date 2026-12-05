/* ============================================================
   SURAJ GOSWAMI DIGITAL — OFFICIAL PRINTABLE PDF & TXT RECEIPTS
   ============================================================ */
(function () {
  if (window.SGDReceipts) return;

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(num) {
    return '₹' + Math.max(0, Math.round(Number(num) || 0)).toLocaleString('en-IN');
  }

  function normalizeOrder(raw) {
    const o = raw || {};
    const cust = o.customer || {};
    const amount = Math.max(0, Math.round(Number(o.amount) || 0));
    const discount = Math.max(0, Math.round(Number(o.discount) || 0));
    const subtotal = Math.max(amount + discount, Math.round(Number(o.subtotal) || (amount + discount)));
    const items = Array.isArray(o.items) && o.items.length > 0
      ? o.items
      : [{ name: o.product || 'Digital Service Package', qty: 1, price: subtotal }];
    const orderId = String(o.orderId || o.order_id || o.paymentId || o.payment_id || 'SGD-ORDER');
    const paymentId = String(o.paymentId || o.payment_id || o.utr || orderId);
    const statusRaw = String(o.status || o.statusText || 'confirmed').toLowerCase();
    const isPaid = statusRaw.includes('paid') || statusRaw.includes('verified') || statusRaw.includes('confirmed');

    return {
      orderId,
      paymentId,
      utr: String(o.utr || ''),
      product: String(o.product || 'Website / Digital Service'),
      items,
      subtotal,
      discount,
      coupon: String(o.coupon || ''),
      amount,
      method: String(o.method || o.payment_method || 'Razorpay / UPI'),
      statusLabel: isPaid ? 'PAID & VERIFIED' : (o.statusText || String(o.status || 'RECORDED').toUpperCase()),
      isPaid,
      date: String(o.date || o.verified_at || o.created || new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })),
      name: String(o.name || cust.name || 'Valued Client'),
      phone: String(o.phone || cust.phone || '—'),
      email: String(o.email || cust.email || ''),
      note: String(o.note || cust.note || ''),
      licenseKey: String(o.licenseKey || o.license_key || ''),
      licensePlan: String(o.licensePlan || o.license_plan || ''),
      licenseExpiresAt: String(o.licenseExpiresAt || o.license_expires_at || ''),
    };
  }

  function buildReceiptHtml(raw) {
    const d = normalizeOrder(raw);
    const rowsHtml = d.items.map((it) => {
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const unit = Math.max(0, Math.round(Number(it.price) || 0));
      return `<tr>
        <td>${esc(it.name || d.product)}</td>
        <td style="text-align:center;">${qty}</td>
        <td style="text-align:right;font-family:monospace;">${esc(formatINR(unit * qty))}</td>
      </tr>`;
    }).join('');

    const discountRow = d.discount > 0
      ? `<tr>
          <td colspan="2" style="color:#059669;font-weight:600;">Promo Discount ${d.coupon ? '(' + esc(d.coupon) + ')' : ''}</td>
          <td style="text-align:right;color:#059669;font-family:monospace;font-weight:700;">-${esc(formatINR(d.discount))}</td>
        </tr>`
      : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Receipt ${esc(d.orderId)} — Suraj Goswami Digital</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#F4F6FB;color:#0F172A;padding:24px;}
  .sheet{max-width:740px;margin:0 auto;background:#fff;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;box-shadow:0 12px 36px rgba(15,23,42,0.08);}
  .top{background:linear-gradient(135deg,#1D4ED8,#4F46E5);color:#fff;padding:28px 30px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;}
  .brand h1{font-size:1.35rem;font-weight:800;letter-spacing:-0.02em;margin-bottom:4px;}
  .brand p{font-size:0.82rem;opacity:0.9;line-height:1.5;}
  .badge{display:inline-block;padding:6px 14px;border-radius:99px;font-size:0.75rem;font-weight:700;background:${d.isPaid ? '#10B981' : '#F59E0B'};color:#fff;letter-spacing:0.05em;}
  .body{padding:28px 30px;}
  .meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;padding-bottom:22px;border-bottom:1px solid #E2E8F0;margin-bottom:22px;}
  .meta-box h4{font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:#64748B;margin-bottom:6px;}
  .meta-box p{font-size:0.88rem;line-height:1.55;color:#1E293B;}
  table{width:100%;border-collapse:collapse;margin-bottom:20px;}
  th{text-align:left;font-size:0.74rem;text-transform:uppercase;letter-spacing:0.06em;color:#64748B;padding:10px 8px;border-bottom:2px solid #E2E8F0;}
  td{padding:12px 8px;border-bottom:1px solid #F1F5F9;font-size:0.9rem;}
  .total-row td{border-top:2px solid #0F172A;border-bottom:none;font-size:1.1rem;font-weight:800;color:#1D4ED8;padding-top:14px;}
  .foot{background:#F8FAFC;padding:18px 30px;border-top:1px solid #E2E8F0;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:0.8rem;color:#64748B;}
  .actions{text-align:center;margin-top:20px;}
  .print-btn{background:#1D4ED8;color:#fff;border:none;padding:11px 22px;border-radius:8px;font-weight:700;font-size:0.9rem;cursor:pointer;}
  @media print{body{background:#fff;padding:0;}.sheet{border:none;box-shadow:none;}.actions{display:none !important;}}
  @media (max-width:560px){.meta-grid{grid-template-columns:1fr;}.top,.body,.foot{padding:20px;}}
</style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div class="brand">
        <h1>Suraj Goswami Digital</h1>
        <p>Web Design · WordPress · SEO · Custom Software<br>surajgoswami.pro · WhatsApp: +91 72890 56643<br>UPI Merchant ID: suraj1461997-3@okhdfcbank</p>
      </div>
      <div style="text-align:right;">
        <div class="badge">${esc(d.statusLabel)}</div>
        <div style="font-size:0.78rem;margin-top:8px;opacity:0.9;">Date: ${esc(d.date)}</div>
      </div>
    </div>
    <div class="body">
      <div class="meta-grid">
        <div class="meta-box">
          <h4>Billed To</h4>
          <p><strong>${esc(d.name)}</strong><br>WhatsApp / Phone: ${esc(d.phone)}${d.email ? '<br>Email: ' + esc(d.email) : ''}${d.note ? '<br>Note: ' + esc(d.note) : ''}</p>
        </div>
        <div class="meta-box">
          <h4>Payment Reference</h4>
          <p>Order ID: <strong style="font-family:monospace;">${esc(d.orderId)}</strong><br>Pay / UTR ID: <strong style="font-family:monospace;">${esc(d.paymentId)}</strong><br>Method: ${esc(d.method)}</p>
        </div>
      </div>
      ${d.licenseKey ? `<div style="margin-bottom:18px;padding:14px 16px;border-radius:10px;background:#ECFDF5;border:1px solid #10B981;">
        <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:#047857;font-weight:700;margin-bottom:4px;">Pro License Key (PC &amp; Android)</div>
        <div style="font-family:monospace;font-size:1.05rem;font-weight:800;color:#0F172A;letter-spacing:0.05em;">${esc(d.licenseKey)}</div>
        <div style="font-size:0.78rem;color:#065F46;margin-top:4px;">Portal &amp; Future Updates: surajgoswami.pro/software.html#my-pro-hub</div>
      </div>` : ''}
      <table>
        <thead><tr><th>Service / Package</th><th style="text-align:center;">Qty</th><th style="text-align:right;">Amount</th></tr></thead>
        <tbody>
          ${rowsHtml}
          ${d.discount > 0 ? `<tr><td colspan="2" style="color:#64748B;">Subtotal</td><td style="text-align:right;font-family:monospace;">${esc(formatINR(d.subtotal))}</td></tr>${discountRow}` : ''}
          <tr class="total-row"><td colspan="2">Total Paid</td><td style="text-align:right;font-family:monospace;">${esc(formatINR(d.amount))}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="foot">
      <span>Official Digital Order Receipt · Generated by Suraj Goswami Digital</span>
      <span>Support: +91 72890 56643</span>
    </div>
  </div>
  <div class="actions">
    <button class="print-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </div>
</body>
</html>`;
  }

  function buildReceiptText(raw) {
    const d = normalizeOrder(raw);
    const lines = [
      '==========================================',
      'OFFICIAL RECEIPT — SURAJ GOSWAMI DIGITAL',
      'Website: https://surajgoswami.pro',
      'WhatsApp: +91 72890 56643',
      'Merchant UPI: suraj1461997-3@okhdfcbank',
      '==========================================',
      `Status      : ${d.statusLabel}`,
      `Date        : ${d.date}`,
      `Order ID    : ${d.orderId}`,
      `Payment Ref : ${d.paymentId}`,
      `Method      : ${d.method}`,
      '------------------------------------------',
      `Client Name : ${d.name}`,
      `WhatsApp    : ${d.phone}`,
      d.email ? `Email       : ${d.email}` : '',
      d.note ? `Project Note: ${d.note}` : '',
      '------------------------------------------',
      'ITEMS:',
    ].filter(Boolean);

    d.items.forEach((it, idx) => {
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const unit = Math.max(0, Math.round(Number(it.price) || 0));
      lines.push(`${idx + 1}. ${it.name || d.product} x${qty} — ${formatINR(unit * qty)}`);
    });

    if (d.discount > 0) {
      lines.push(`Subtotal    : ${formatINR(d.subtotal)}`);
      lines.push(`Discount${d.coupon ? ' (' + d.coupon + ')' : ''}: -${formatINR(d.discount)}`);
    }
    lines.push('------------------------------------------');
    lines.push(`TOTAL PAID  : ${formatINR(d.amount)}`);
    if (d.licenseKey) {
      lines.push('------------------------------------------');
      lines.push(`PRO KEY     : ${d.licenseKey}`);
      if (d.licensePlan) lines.push(`PLAN        : ${d.licensePlan}`);
      if (d.licenseExpiresAt) lines.push(`VALID UNTIL : ${d.licenseExpiresAt}`);
      lines.push('PORTAL/UPDATES: https://surajgoswami.pro/software.html#my-pro-hub');
    }
    lines.push('==========================================');
    return lines.join('\n');
  }

  function triggerBlobDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function printReceipt(raw) {
    const html = buildReceiptHtml(raw);
    const existing = document.getElementById('sgd-print-frame');
    if (existing) existing.remove();
    const frame = document.createElement('iframe');
    frame.id = 'sgd-print-frame';
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
    document.body.appendChild(frame);
    const doc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
    if (!doc) {
      downloadHtmlReceipt(raw);
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch {
        downloadHtmlReceipt(raw);
      }
    }, 250);
  }

  function downloadHtmlReceipt(raw) {
    const d = normalizeOrder(raw);
    const safeId = d.orderId.replace(/[^a-zA-Z0-9_-]/g, '');
    triggerBlobDownload(`SGD-Receipt-${safeId}.html`, buildReceiptHtml(d), 'text/html;charset=utf-8');
  }

  function downloadTextReceipt(raw) {
    const d = normalizeOrder(raw);
    const safeId = d.orderId.replace(/[^a-zA-Z0-9_-]/g, '');
    triggerBlobDownload(`SGD-Receipt-${safeId}.txt`, buildReceiptText(d), 'text/plain;charset=utf-8');
  }

  window.SGDReceipts = {
    printReceipt,
    downloadHtmlReceipt,
    downloadTextReceipt,
    buildReceiptText,
  };
})();
