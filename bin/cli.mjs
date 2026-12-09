#!/usr/bin/env node
/**
 * InvoiceMint x402 CLI & local stdio MCP server.
 */

import fs from "node:fs";
import readline from "node:readline";
import { CANONICAL_URL } from "../src/config.js";
import { handleMcpRequest } from "../src/mcp.js";
import { generateInvoicePdf } from "../src/pdfEngine.js";
import { evaluateInvoiceTaxAndFees } from "../src/taxRules.js";

const argv = process.argv.slice(2);

if (argv.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const out = await handleMcpRequest({ body: msg, baseUrl: CANONICAL_URL });
      if (out.status !== 204 && out.body) {
        process.stdout.write(JSON.stringify(out.body) + "\n");
      }
    } catch (err) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n");
    }
  });
} else if (argv.includes("--tax")) {
  const idx = argv.indexOf("--tax");
  const sellerCountry = argv[idx + 1] || "US";
  const buyerCountry = argv[idx + 2] || "DE";
  const amount = Number(argv[idx + 3] || 3000);
  const res = evaluateInvoiceTaxAndFees({ sellerCountry, buyerCountry, amount, buyerVatId: "VAT123456" });
  console.log(JSON.stringify(res, null, 2));
} else if (argv.includes("--pdf")) {
  const outIdx = argv.indexOf("--out");
  const amtIdx = argv.indexOf("--amount");
  const buyerIdx = argv.indexOf("--buyer");
  const amount = amtIdx >= 0 ? Number(argv[amtIdx + 1]) : 3000;
  const buyerCountry = buyerIdx >= 0 ? argv[buyerIdx + 1] : "DE";
  const generated = generateInvoicePdf({ amount, buyerCountry });
  const target = outIdx >= 0 ? argv[outIdx + 1] : generated.filename;
  if (!argv.includes("--dry")) {
    fs.writeFileSync(target, generated.buffer);
  }
  console.log(JSON.stringify({ written: !argv.includes("--dry"), file: target, byteLength: generated.byteLength, sha256: generated.sha256 }, null, 2));
} else {
  const generated = generateInvoicePdf({ amount: 3000, sellerCountry: "US", buyerCountry: "DE" });
  console.log(JSON.stringify({
    service: "invoicemint-x402",
    url: CANONICAL_URL,
    sampleInvoice: generated.invoiceNumber,
    byteLength: generated.byteLength,
    sha256: generated.sha256,
    taxRegime: generated.invoice.taxEval.regime,
    savingsVsStripeUsd: generated.invoice.taxEval.feeComparison.netSavingsUsd,
  }, null, 2));
}
