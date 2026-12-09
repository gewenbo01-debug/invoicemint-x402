/**
 * HTML SSR Pages, Programmatic SEO Tax/Invoicing Guides & Dynamic SVG Badge for InvoiceMint x402.
 */

import { CANONICAL_URL, GUIDE_SLUGS, HUB_URL, PAYMENT_PORTAL, PAYPAL_URL, PAY_TO_ADDRESS, PRICING, REPO_URL, SERVICE_NAME } from "./config.js";
import { JURISDICTIONS, evaluateInvoiceTaxAndFees } from "./taxRules.js";
import { getKitManifest } from "./txVerifier.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHead({ title, description, canonicalPath, extraJsonLd = null }) {
  const canonicalUrl = `${CANONICAL_URL}${canonicalPath}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SERVICE_NAME,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any",
      url: canonicalUrl,
      offers: { "@type": "Offer", price: String(PRICING.kitUsd), priceCurrency: "USD" },
      author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
    },
    ...(extraJsonLd ? [extraJsonLd] : []),
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow" />
  <meta name="theme-color" content="#0b111a" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <script src="https://dashboard.psyverse.fun/tracker.js" defer></script>
  <style>
    :root { --bg: #0b111a; --card: #111927; --border: #203048; --text: #ebf2fa; --muted: #92a6c2; --accent: #10b981; --gold: #f59e0b; --red: #fb7185; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 58px 18px 64px; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); line-height: 1.55; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1080px; margin: 0 auto; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 22px; margin-bottom: 18px; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; border: 1px solid var(--border); }
    .b-free { color: var(--accent); border-color: rgba(16,185,129,.35); background: rgba(16,185,129,.10); }
    .b-warn { color: var(--gold); border-color: rgba(245,158,11,.35); background: rgba(245,158,11,.10); }
    .b-risk { color: var(--red); border-color: rgba(251,113,133,.35); background: rgba(251,113,133,.10); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
    .btn { display: inline-block; background: var(--accent); color: #041b12; font-weight: 700; padding: 10px 16px; border-radius: 10px; border: 0; cursor: pointer; font-size: 14px; }
    .btn-ghost { background: transparent; color: var(--text); border: 1px solid var(--border); }
    label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 4px; font-weight: 600; }
    input, select { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border); background: #080d15; color: var(--text); font-size: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 9px 8px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); font-weight: 600; }
    pre { background: #070b12; border: 1px solid var(--border); border-radius: 10px; padding: 12px; overflow-x: auto; font-size: 12px; }
    h1 { font-size: 32px; line-height: 1.2; margin: 10px 0 12px; }
    h2 { font-size: 20px; margin: 0 0 10px; }
    .muted { color: var(--muted); }
    .stat { font-size: 26px; font-weight: 800; color: var(--accent); }
  </style>
</head>`;
}

export function renderHomePage() {
  const manifest = getKitManifest();
  const sampleEval = evaluateInvoiceTaxAndFees({
    sellerCountry: "US",
    buyerCountry: "DE",
    buyerType: "B2B",
    buyerVatId: "DE299881234",
    amount: 3000,
    currency: "USDC",
  });
  const countryOptions = JURISDICTIONS.map(
    (j) => `<option value="${j.code}">${esc(j.code)} — ${esc(j.name)} (${esc(j.taxName)} ${j.standardRatePct}%)</option>`
  ).join("");
  const guideLinks = GUIDE_SLUGS.map(
    (g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a><div class="muted" style="font-size:12px;">${esc(g.description)}</div></li>`
  ).join("");

  return `${layoutHead({
    title: "InvoiceMint x402 — Deterministic A4 PDF Invoice Engine & 28-Country VAT/W-8BEN Checker",
    description:
      "Generate valid, watermark-free A4 PDF invoices in <5ms with EU VAT reverse-charge, W-8BEN & USDC settlement rails. Save $145+ per $3,000 invoice vs Stripe Invoicing.",
    canonicalPath: "/",
  })}
<body>
<div class="wrap">
  <div class="card">
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
      <span class="badge b-free">FREE A4 PDF + VAT CHECKER</span>
      <span class="badge b-warn">x402 $0.005 / CALL (BASE USDC)</span>
      <span class="badge b-free">ZERO CHROMIUM · &lt;5MS PDF 1.4</span>
    </div>
    <h1>Stripe Invoicing + international card fees cost you $145+ per $3,000 invoice—and wrong VAT triggers 30% withholding.</h1>
    <p class="muted" style="font-size:16px;">
      Cross-border builders lose 4.9%–6.2% on every SaaS or freelance payout, yet missing an EU Directive 2006/112/EC reverse-charge line or W-8BEN notice stalls enterprise AP for weeks.
      After 42 hours auditing 28 digital tax regimes and 140+ cross-border invoices, we built a pure-Node PDF 1.4 invoice engine with zero headless browser bloat, so both humans and AI agents mint audit-ready A4 PDFs in under 5ms.
    </p>
    <div class="grid" style="margin-top:16px;">
      <div class="card" style="margin:0;padding:14px;"><div class="stat">$${sampleEval.feeComparison.netSavingsUsd.toFixed(2)}</div><div class="muted" style="font-size:12px;">Saved per $3,000 cross-border invoice vs Stripe</div></div>
      <div class="card" style="margin:0;padding:14px;"><div class="stat">28</div><div class="muted" style="font-size:12px;">EU/UK/US/APAC VAT &amp; W-8BEN rule sets</div></div>
      <div class="card" style="margin:0;padding:14px;"><div class="stat">&lt;5 ms</div><div class="muted" style="font-size:12px;">Deterministic binary PDF 1.4 generation</div></div>
      <div class="card" style="margin:0;padding:14px;"><div class="stat">$${PRICING.kitUsd} / $0.005</div><div class="muted" style="font-size:12px;">Billing Kit ZIP / x402 API per PDF</div></div>
    </div>
  </div>

  <div class="card" id="builder">
    <h2>1. Free Instant A4 PDF Invoice Builder &amp; Tax Compliance Checker</h2>
    <p class="muted" style="font-size:13px;">Zero signup, zero watermark. Outputs spec-compliant binary <code>application/pdf</code> + calculates reverse-charge VAT and Stripe fee savings.</p>
    <form id="invForm" class="grid" onsubmit="return false;">
      <div><label>Invoice #</label><input id="fNum" value="INV-2026-0042" /></div>
      <div><label>Seller Name</label><input id="fSeller" value="GeWenbo Studio (gewenbo.eth)" /></div>
      <div><label>Seller Country</label><select id="fSellerCountry">${countryOptions}</select></div>
      <div><label>Buyer Name</label><input id="fBuyer" value="Acme Cloud GmbH" /></div>
      <div><label>Buyer Country</label><select id="fBuyerCountry">${countryOptions}</select></div>
      <div><label>Buyer Type</label><select id="fBuyerType"><option value="B2B" selected>B2B (Business)</option><option value="B2C">B2C (Consumer)</option></select></div>
      <div><label>Buyer VAT / Tax ID (if EU B2B)</label><input id="fVat" value="DE299881234" /></div>
      <div><label>Amount (Subtotal)</label><input id="fAmt" type="number" min="1" step="0.01" value="3000" /></div>
      <div><label>Currency</label><select id="fCur"><option value="USDC" selected>USDC (Base/EVM)</option><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="USDT">USDT</option></select></div>
      <div><label>Line Item Description</label><input id="fItem" value="AI Agent Integration &amp; Sovereign Billing Sprint" /></div>
      <div><label>On-Chain TxHash (Optional Receipt Proof)</label><input id="fTx" placeholder="0x... (optional)" /></div>
      <div style="display:flex;align-items:flex-end;gap:10px;">
        <button class="btn" type="button" onclick="downloadPdf()">Download A4 PDF</button>
        <button class="btn btn-ghost" type="button" onclick="runPreview()">Audit Tax &amp; Fees</button>
      </div>
    </form>
    <div id="previewOut" style="margin-top:14px;"></div>
  </div>

  <div class="card">
    <h2>2. 28-Jurisdiction Digital Tax &amp; Reverse-Charge Matrix</h2>
    <div style="overflow-x:auto;">
      <table>
        <thead><tr><th>Code</th><th>Jurisdiction</th><th>Tax</th><th>B2C Digital</th><th>B2B Reverse Charge</th><th>Threshold / Filing Note</th></tr></thead>
        <tbody>
          ${JURISDICTIONS.slice(0, 12)
            .map(
              (j) =>
                `<tr><td><code>${j.code}</code></td><td>${esc(j.name)}</td><td>${esc(j.taxName)}</td><td>${j.digitalB2cRatePct}%</td><td>${j.b2bReverseCharge ? '<span class="badge b-free">Yes</span>' : '<span class="badge b-warn">No</span>'}</td><td class="muted">${esc(j.thresholdNote)}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
    <p class="muted" style="font-size:12px;margin-top:10px;">Full 28 jurisdictions available via <code>GET /api/tax-rules</code>, MCP <code>calculate_digital_tax</code>, or <code>npx -y github:gewenbo01-debug/invoicemint-x402 --tax US DE 3000</code>.</p>
  </div>

  <div class="grid">
    <div class="card" id="checkout">
      <h2>3. Sovereign Billing Kit ZIP ($${PRICING.kitUsd})</h2>
      <p class="muted" style="font-size:13px;">${manifest.totalFiles} production files (${manifest.totalLines} lines): standalone Node/TS PDF-1.4 writer, 28-country tax JSON, 5-chain USDC/USDT verifier, EU Art. 196 &amp; W-8BEN legal clauses, and batch CLI.</p>
      <ul style="font-size:13px;padding-left:18px;color:var(--muted);">
        ${manifest.files.map((f) => `<li><code>${esc(f.path)}</code> (${f.lines} lines, ${f.bytes} B)</li>`).join("")}
      </ul>
      <div style="margin-top:12px;padding:12px;border-radius:10px;background:#080d15;border:1px solid var(--border);font-size:12px;">
        <strong>Instant 5-Chain USDC / USDT Checkout ($${PRICING.kitUsd}+):</strong><br/>
        Send $${PRICING.kitUsd} USDC or USDT on Base, Arbitrum, Polygon, Ethereum, or Optimism to <code>${PAY_TO_ADDRESS}</code> (<code>gewenbo.eth</code>), then paste txHash:
        <div style="display:flex;gap:8px;margin-top:8px;">
          <select id="cChain" style="width:130px;"><option value="base">Base</option><option value="arbitrum">Arbitrum</option><option value="polygon">Polygon</option><option value="ethereum">Ethereum</option><option value="optimism">Optimism</option></select>
          <input id="cTx" placeholder="0x transaction hash..." />
          <button class="btn" type="button" onclick="verifyTx()">Unlock ZIP</button>
        </div>
        <div id="txOut" style="margin-top:8px;"></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
        <a class="btn" href="${HUB_URL}">Get All-16-Kit Bundle ($59 vs $384)</a>
        <a class="btn btn-ghost" href="${PAYPAL_URL}">PayPal $${PRICING.kitUsd}</a>
        <a class="btn btn-ghost" href="${PAYMENT_PORTAL}">WeChat / Alipay / Card</a>
      </div>
    </div>

    <div class="card">
      <h2>4. AI Agent x402 API &amp; Streamable MCP</h2>
      <p class="muted" style="font-size:13px;">Pay-per-invoice <strong>$0.005 Base USDC</strong> via HTTP 402 (PayAI Facilitator) or plug into Claude Desktop / Cursor via local <code>stdio</code> or remote Streamable HTTP.</p>
      <pre># Paid x402 A4 PDF JSON + Base64 ($0.005 Base USDC)
curl "${CANONICAL_URL}/api/invoice-pdf?amount=3000&amp;buyerCountry=DE&amp;currency=USDC"

# Instant CLI PDF generation (zero install)
npx -y github:gewenbo01-debug/invoicemint-x402 --pdf --amount 3000 --buyer DE

# Remote MCP Server
${CANONICAL_URL}/mcp</pre>
      <p style="font-size:13px;">
        <a href="/openapi.json">OpenAPI 3.1</a> ·
        <a href="/.well-known/x402.json">x402.json</a> ·
        <a href="/.well-known/mcp.json">mcp.json</a> ·
        <a href="/llms.txt">llms.txt</a> ·
        <a href="/report?sellerCountry=US&buyerCountry=DE&amount=3000">Sample Report</a> ·
        <a href="${REPO_URL}">GitHub</a> ·
        <a href="https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/invoicemint-x402">Glama MCP</a>
      </p>
    </div>
  </div>

  <div class="card">
    <h2>5. Cross-Border Tax &amp; Zero-Fee Invoicing Guides</h2>
    <ul style="display:grid;gap:10px;padding-left:18px;">${guideLinks}</ul>
  </div>
</div>

<script>
document.getElementById('fBuyerCountry').value = 'DE';
function qParams() {
  const p = new URLSearchParams({
    invoiceNumber: document.getElementById('fNum').value,
    sellerName: document.getElementById('fSeller').value,
    sellerCountry: document.getElementById('fSellerCountry').value,
    buyerName: document.getElementById('fBuyer').value,
    buyerCountry: document.getElementById('fBuyerCountry').value,
    buyerType: document.getElementById('fBuyerType').value,
    buyerVatId: document.getElementById('fVat').value,
    amount: document.getElementById('fAmt').value,
    currency: document.getElementById('fCur').value,
    itemDescription: document.getElementById('fItem').value,
    txHash: document.getElementById('fTx').value,
  });
  return p.toString();
}
function downloadPdf() {
  window.open('/api/invoice.pdf?' + qParams(), '_blank');
}
async function runPreview() {
  const res = await fetch('/api/preview?' + qParams());
  const d = await res.json();
  const tax = d.taxEval || {};
  const fee = tax.feeComparison || {};
  document.getElementById('previewOut').innerHTML =
    '<div style="padding:12px;border-radius:10px;background:#080d15;border:1px solid #203048;font-size:13px;">' +
    '<strong>Regime:</strong> ' + tax.regime + ' (' + tax.taxRatePct + '% ' + tax.taxName + ') · ' +
    '<strong>Total:</strong> ' + tax.total + ' ' + tax.currency + ' · ' +
    '<strong style="color:#10b981;">Saved vs Stripe: $' + Number(fee.netSavingsUsd || 0).toFixed(2) + '</strong><br/>' +
    '<span class="muted">' + tax.legalNote + (tax.w8benNote ? ' | ' + tax.w8benNote : '') + '</span><br/>' +
    '<span class="muted">PDF Size: ' + d.byteLength + ' bytes · SHA-256: <code>' + d.sha256 + '</code></span>' +
    '</div>';
}
async function verifyTx() {
  const out = document.getElementById('txOut');
  out.textContent = 'Verifying on-chain receipt...';
  const res = await fetch('/api/verify-tx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chain: document.getElementById('cChain').value, txHash: document.getElementById('cTx').value }),
  });
  const d = await res.json();
  if (d.verified) {
    out.innerHTML = '<span style="color:#10b981;">Verified $' + d.amountUsd + ' ' + d.token + '!</span> <a href="' + d.downloadUrl + '">Download ZIP Now</a>';
  } else {
    out.innerHTML = '<span style="color:#fb7185;">' + (d.error || 'Verification failed') + '</span>';
  }
}
runPreview();
</script>
</body>
</html>`;
}

export function renderReportPage(taxEval, pdfMeta) {
  const fee = taxEval.feeComparison;
  return `${layoutHead({
    title: `Invoice Compliance Report (${taxEval.seller.code} -> ${taxEval.buyer.code}) | ${SERVICE_NAME}`,
    description: `Cross-border tax audit for ${taxEval.seller.name} to ${taxEval.buyer.name}: ${taxEval.regime}, saves $${fee.netSavingsUsd.toFixed(2)} vs Stripe.`,
    canonicalPath: "/report",
  })}
<body>
<div class="wrap">
  <div class="card">
    <a href="/">&larr; Back to InvoiceMint Builder</a>
    <h1>Invoice Compliance &amp; Fee Report: ${esc(taxEval.seller.code)} &rarr; ${esc(taxEval.buyer.code)} (${esc(taxEval.buyer.type)})</h1>
    <p class="muted">${esc(taxEval.legalNote)}</p>
    <div class="grid">
      <div class="card" style="margin:0;"><div class="stat">${taxEval.taxRatePct}%</div><div class="muted">${esc(taxEval.taxName)} (${esc(taxEval.regime)})</div></div>
      <div class="card" style="margin:0;"><div class="stat">$${fee.netSavingsUsd.toFixed(2)}</div><div class="muted">Saved vs Stripe ($${fee.stripeInvoicingAndCardFeeUsd.toFixed(2)})</div></div>
      <div class="card" style="margin:0;"><div class="stat">${pdfMeta.byteLength} B</div><div class="muted">Deterministic PDF 1.4 Size</div></div>
    </div>
    <p style="margin-top:16px;">
      <a class="btn" href="/api/invoice.pdf?sellerCountry=${esc(taxEval.seller.code)}&buyerCountry=${esc(taxEval.buyer.code)}&buyerType=${esc(taxEval.buyer.type)}&amount=${taxEval.subtotal}&currency=${esc(taxEval.currency)}">Download Valid A4 PDF</a>
      <a class="btn btn-ghost" href="${HUB_URL}">Upgrade to All-16-Kit ($59)</a>
    </p>
  </div>
</div>
</body>
</html>`;
}

export function renderBadgeSvg(taxEval) {
  const label = `${taxEval.seller.code}->${taxEval.buyer.code} ${taxEval.taxRatePct}% VAT`;
  const val = `Saves $${taxEval.feeComparison.netSavingsUsd.toFixed(0)} vs Stripe`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="268" height="22" role="img" aria-label="InvoiceMint">
  <rect width="128" height="22" rx="4" fill="#111927"/>
  <rect x="128" width="140" height="22" rx="4" fill="#10b981"/>
  <text x="64" y="15" fill="#ebf2fa" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" text-anchor="middle">${esc(label)}</text>
  <text x="198" y="15" fill="#041b12" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${esc(val)}</text>
</svg>`;
}

export function renderGuidePage(guide) {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How does ${guide.title.split(":")[0]} work with InvoiceMint x402?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${guide.description} InvoiceMint generates deterministic PDF 1.4 invoices in <5ms with 28-jurisdiction tax clauses and Base USDC settlement rails.`,
        },
      },
      {
        "@type": "Question",
        name: "Does InvoiceMint require headless Chrome or Puppeteer?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No. InvoiceMint writes raw PDF 1.4 byte streams and xref tables in pure Node.js with zero external dependencies.",
        },
      },
    ],
  };

  return `${layoutHead({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalPath: `/guides/${guide.slug}`,
    extraJsonLd: faqLd,
  })}
<body>
<div class="wrap">
  <div class="card">
    <a href="/">&larr; InvoiceMint x402 Home</a>
    <h1>${esc(guide.title)}</h1>
    <p class="muted" style="font-size:16px;">${esc(guide.description)}</p>
    <h2>Actionable Rules &amp; Audit Checklist</h2>
    <ul>
      <li><strong>Eliminate 4.9%–6.2% Invoice Fee Drain:</strong> On a $3,000 cross-border invoice, Stripe Invoicing (0.4%) plus international card &amp; FX fees (4.4% + $0.30) take $144.30; Base USDC settlement costs ~$0.01.</li>
      <li><strong>EU Directive 2006/112/EC Art. 196:</strong> Always print the customer's verified EU VAT ID and explicit reverse-charge statement on B2B cross-border invoices.</li>
      <li><strong>IRS Form W-8BEN Protection:</strong> Non-US studios billing US entities must declare offshore service performance and attach W-8BEN to avoid 30% backup withholding.</li>
    </ul>
    <p style="margin-top:18px;">
      <a class="btn" href="/">Build Free A4 PDF Invoice</a>
      <a class="btn btn-ghost" href="/#checkout">Get $19 Billing Kit ZIP</a>
    </p>
  </div>
</div>
</body>
</html>`;
}
