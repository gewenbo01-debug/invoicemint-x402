/**
 * Zero-Dependency Pure-Node PDF 1.4 A4 Invoice & Receipt Engine.
 * Produces deterministic, spec-compliant binary PDF buffers (<5ms, zero Chromium).
 */

import crypto from "node:crypto";
import { PAY_TO_ADDRESS } from "./config.js";
import { evaluateInvoiceTaxAndFees } from "./taxRules.js";

function sanitizePdfAscii(str) {
  return String(str ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .trim();
}

function wrapText(text, maxChars = 84) {
  const words = sanitizePdfAscii(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ` ${w}`;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function fmtMoney(amount, currency) {
  const num = Number(amount || 0).toFixed(2);
  const cur = String(currency || "USD").toUpperCase();
  if (cur === "USD") return `$${num} USD`;
  if (cur === "EUR") return `EUR ${num}`;
  if (cur === "GBP") return `GBP ${num}`;
  return `${num} ${cur}`;
}

export function normalizeInvoiceInput(raw = {}) {
  const itemsRaw = Array.isArray(raw.items) && raw.items.length > 0
    ? raw.items
    : [
        {
          description: raw.itemDescription || "AI Agent Integration & Sovereign Architecture Sprint",
          qty: Number(raw.qty || 1),
          unitPrice: Number(raw.amount ?? 3000),
        },
      ];

  const items = itemsRaw.slice(0, 12).map((it) => {
    const qty = Math.max(0.01, Number(it.qty || 1));
    const unitPrice = Math.max(0, Number(it.unitPrice ?? it.price ?? 0));
    const lineTotal = Number((qty * unitPrice).toFixed(2));
    return {
      description: String(it.description || "Consulting & Software Services").slice(0, 90),
      qty,
      unitPrice,
      lineTotal,
    };
  });

  const subtotal = Number(items.reduce((acc, it) => acc + it.lineTotal, 0).toFixed(2));
  const currency = String(raw.currency || "USDC").toUpperCase().slice(0, 8);
  const sellerCountry = String(raw.sellerCountry || "US").toUpperCase();
  const buyerCountry = String(raw.buyerCountry || "DE").toUpperCase();
  const buyerType = String(raw.buyerType || "B2B").toUpperCase();
  const buyerVatId = String(raw.buyerVatId || "DE299881234").trim();

  const taxEval = evaluateInvoiceTaxAndFees({
    sellerCountry,
    buyerCountry,
    buyerType,
    buyerVatId,
    amount: subtotal,
    currency,
  });

  return {
    invoiceNumber: String(raw.invoiceNumber || "INV-2026-0042").slice(0, 32),
    issueDate: String(raw.issueDate || "2026-12-10").slice(0, 20),
    dueDate: String(raw.dueDate || "2026-12-24").slice(0, 20),
    seller: {
      name: String(raw.sellerName || "GeWenbo Studio (gewenbo.eth)").slice(0, 64),
      email: String(raw.sellerEmail || "gewenbo888@gmail.com").slice(0, 64),
      address: String(raw.sellerAddress || "Independent Software Studio, Remote").slice(0, 80),
      country: sellerCountry,
    },
    buyer: {
      name: String(raw.buyerName || "Acme Cloud GmbH").slice(0, 64),
      email: String(raw.buyerEmail || "ap@acme-cloud.example").slice(0, 64),
      address: String(raw.buyerAddress || "Friedrichstrasse 114A, Berlin").slice(0, 80),
      country: buyerCountry,
      vatId: buyerVatId,
    },
    currency,
    paymentRail: String(raw.paymentRail || "Base USDC (0% fee) / PayPal / Direct Bank").slice(0, 64),
    paymentTarget: String(raw.paymentTarget || `${PAY_TO_ADDRESS} (gewenbo.eth) | https://psyverse.fun/payment`).slice(0, 96),
    txHash: String(raw.txHash || "").trim().slice(0, 80),
    items,
    taxEval,
  };
}

export function generateInvoicePdf(rawInput = {}) {
  const inv = normalizeInvoiceInput(rawInput);
  const cmds = [];

  const textLine = (font, size, x, y, str, rgb = "0.08 0.11 0.16") => {
    cmds.push(`BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${x} ${y} Tm (${sanitizePdfAscii(str)}) Tj ET`);
  };
  const rectFill = (x, y, w, h, rgb) => {
    cmds.push(`${rgb} rg ${x} ${y} ${w} ${h} re f`);
  };
  const lineDraw = (x1, y1, x2, y2, rgb = "0.84 0.87 0.91", width = 0.75) => {
    cmds.push(`${width} w ${rgb} RG ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  // A4 page: 595 x 842 pt
  // Top dark slate banner
  rectFill(0, 756, 595, 86, "0.05 0.08 0.13");
  rectFill(0, 752, 595, 4, "0.06 0.73 0.51");
  textLine("F2", 22, 44, 796, "INVOICE / RECEIPT", "1 1 1");
  textLine("F1", 10, 44, 774, "Generated deterministically via InvoiceMint x402 (invoicemint.psyverse.fun)", "0.62 0.72 0.84");
  textLine("F2", 12, 410, 800, `# ${inv.invoiceNumber}`, "0.06 0.73 0.51");
  textLine("F1", 9.5, 410, 783, `Issued: ${inv.issueDate}`, "0.85 0.90 0.96");
  textLine("F1", 9.5, 410, 769, `Due:    ${inv.dueDate}`, "0.85 0.90 0.96");

  // Seller & Buyer panels
  rectFill(44, 636, 246, 98, "0.96 0.98 0.99");
  rectFill(305, 636, 246, 98, "0.96 0.98 0.99");
  textLine("F2", 9, 56, 718, "FROM (SELLER)", "0.06 0.55 0.39");
  textLine("F2", 11, 56, 701, inv.seller.name);
  textLine("F1", 9, 56, 686, inv.seller.email, "0.30 0.36 0.45");
  textLine("F1", 9, 56, 672, inv.seller.address, "0.30 0.36 0.45");
  textLine("F1", 9, 56, 656, `Jurisdiction: ${inv.taxEval.seller.name} (${inv.seller.country})`, "0.30 0.36 0.45");

  textLine("F2", 9, 317, 718, `BILL TO (${inv.taxEval.buyer.type})`, "0.06 0.55 0.39");
  textLine("F2", 11, 317, 701, inv.buyer.name);
  textLine("F1", 9, 317, 686, inv.buyer.email, "0.30 0.36 0.45");
  textLine("F1", 9, 317, 672, inv.buyer.address, "0.30 0.36 0.45");
  textLine("F1", 9, 317, 656, `Country: ${inv.taxEval.buyer.name} (${inv.buyer.country})`, "0.30 0.36 0.45");
  if (inv.buyer.vatId) {
    textLine("F1", 8.5, 317, 643, `Tax / VAT ID: ${inv.buyer.vatId}`, "0.30 0.36 0.45");
  }

  // Table header
  rectFill(44, 592, 507, 24, "0.09 0.13 0.20");
  textLine("F2", 9, 54, 600, "DESCRIPTION", "1 1 1");
  textLine("F2", 9, 355, 600, "QTY", "1 1 1");
  textLine("F2", 9, 410, 600, "UNIT PRICE", "1 1 1");
  textLine("F2", 9, 488, 600, "AMOUNT", "1 1 1");

  let y = 572;
  for (const item of inv.items) {
    textLine("F1", 9.5, 54, y, item.description.slice(0, 56));
    textLine("F1", 9.5, 355, y, String(item.qty));
    textLine("F1", 9.5, 410, y, fmtMoney(item.unitPrice, inv.currency));
    textLine("F2", 9.5, 488, y, fmtMoney(item.lineTotal, inv.currency));
    lineDraw(44, y - 8, 551, y - 8);
    y -= 24;
  }

  // Totals box
  const boxTop = Math.min(y - 8, 430);
  rectFill(320, boxTop - 76, 231, 82, "0.95 0.99 0.97");
  lineDraw(320, boxTop + 6, 551, boxTop + 6, "0.06 0.73 0.51", 1.2);
  textLine("F1", 9.5, 332, boxTop - 12, "Subtotal:", "0.30 0.36 0.45");
  textLine("F1", 9.5, 455, boxTop - 12, fmtMoney(inv.taxEval.subtotal, inv.currency));
  textLine("F1", 9.5, 332, boxTop - 30, `${inv.taxEval.taxName} (${inv.taxEval.taxRatePct}%):`, "0.30 0.36 0.45");
  textLine("F1", 9.5, 455, boxTop - 30, fmtMoney(inv.taxEval.taxAmount, inv.currency));
  lineDraw(332, boxTop - 42, 540, boxTop - 42, "0.78 0.85 0.82", 0.75);
  textLine("F2", 11.5, 332, boxTop - 62, "TOTAL DUE:", "0.05 0.45 0.32");
  textLine("F2", 11.5, 445, boxTop - 62, fmtMoney(inv.taxEval.total, inv.currency), "0.05 0.45 0.32");

  // Tax compliance & W-8BEN notes
  let noteY = boxTop - 110;
  textLine("F2", 9.5, 44, noteY, "TAX & COMPLIANCE STATEMENT", "0.06 0.55 0.39");
  noteY -= 15;
  for (const line of wrapText(inv.taxEval.legalNote, 88)) {
    textLine("F1", 8.8, 44, noteY, line, "0.25 0.30 0.38");
    noteY -= 13;
  }
  if (inv.taxEval.w8benNote) {
    for (const line of wrapText(inv.taxEval.w8benNote, 88)) {
      textLine("F1", 8.8, 44, noteY, line, "0.60 0.35 0.05");
      noteY -= 13;
    }
  }

  // Settlement Rail block
  noteY -= 12;
  rectFill(44, Math.max(82, noteY - 66), 507, 74, "0.96 0.97 0.99");
  textLine("F2", 9.5, 56, Math.max(138, noteY - 8), "SETTLEMENT RAILS (0% PLATFORM CUT)", "0.08 0.11 0.16");
  textLine("F1", 8.8, 56, Math.max(123, noteY - 24), `Rail: ${inv.paymentRail}`, "0.25 0.30 0.38");
  textLine("F1", 8.8, 56, Math.max(109, noteY - 38), `Pay To: ${inv.paymentTarget}`, "0.25 0.30 0.38");
  if (inv.txHash) {
    textLine("F1", 8.5, 56, Math.max(95, noteY - 52), `On-Chain TxHash: ${inv.txHash}`, "0.05 0.45 0.32");
  } else {
    textLine(
      "F1",
      8.5,
      56,
      Math.max(95, noteY - 52),
      `Estimated Fee Saved vs Stripe Invoicing + Card: $${inv.taxEval.feeComparison.netSavingsUsd.toFixed(2)} USD`,
      "0.05 0.45 0.32"
    );
  }

  const streamContent = cmds.join("\n") + "\n";
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const buffer = Buffer.from(pdf, "utf8");
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  return {
    invoiceNumber: inv.invoiceNumber,
    filename: `${inv.invoiceNumber.toLowerCase().replace(/[^a-z0-9-_]/g, "-")}.pdf`,
    byteLength: buffer.length,
    sha256,
    pdfBase64: buffer.toString("base64"),
    buffer,
    invoice: inv,
  };
}
