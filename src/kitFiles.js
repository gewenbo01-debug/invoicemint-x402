/**
 * 7-file production payload for the $19 InvoiceMint Sovereign Billing Kit ZIP.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JURISDICTIONS } from "./taxRules.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PDF_ENGINE_SRC = fs.readFileSync(path.join(__dirname, "pdfEngine.js"), "utf8");
const TAX_RULES_SRC = fs.readFileSync(path.join(__dirname, "taxRules.js"), "utf8");

export function buildKitFiles() {
  return [
    {
      name: "README.md",
      content: `# InvoiceMint Sovereign Billing Kit (v1.0)

Zero-dependency deterministic A4 PDF invoice engine, 28-jurisdiction VAT/GST/W-8BEN rules, and 5-chain USDC/USDT + PayPal verification toolkit.

## Included Files
- \`pdf-engine.mjs\`: Pure-Node PDF 1.4 A4 generator (<5ms, zero Chromium/Puppeteer)
- \`tax-rules.json\`: 28-country VAT/GST/reverse-charge & threshold matrix
- \`tax-calculator.mjs\`: Deterministic reverse-charge + W-8BEN + Stripe savings helper
- \`dual-rail-verifier.mjs\`: 5-chain Base/Arbitrum/Polygon/ETH/Optimism USDC/USDT receipt verifier
- \`invoice-clauses.md\`: EU Directive 2006/112/EC Art. 196, W-8BEN & USDC audit clauses
- \`batch-invoice.mjs\`: CLI batch PDF generator reading JSON invoices
- \`LICENSE\`: Commercial MIT license
`,
    },
    {
      name: "pdf-engine.mjs",
      content: PDF_ENGINE_SRC.replace("./config.js", "./dual-rail-verifier.mjs").replace("./taxRules.js", "./tax-calculator.mjs"),
    },
    {
      name: "tax-rules.json",
      content: JSON.stringify(JURISDICTIONS, null, 2),
    },
    {
      name: "tax-calculator.mjs",
      content: TAX_RULES_SRC,
    },
    {
      name: "dual-rail-verifier.mjs",
      content: `/**
 * Minimal 5-Chain EVM USDC/USDT Receipt Verifier (Base, Arbitrum, Polygon, Ethereum, Optimism).
 */
export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export const CHAINS = {
  base: { rpc: "https://base-rpc.publicnode.com", usdc: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
  arbitrum: { rpc: "https://arb1.arbitrum.io/rpc", usdc: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", usdt: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9" },
  polygon: { rpc: "https://polygon-bor-rpc.publicnode.com", usdc: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", usdt: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F" },
  ethereum: { rpc: "https://ethereum-rpc.publicnode.com", usdc: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", usdt: "0xdAC17F958D2ee523a2206206994597C13D831ec7" },
  optimism: { rpc: "https://mainnet.optimism.io", usdc: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", usdt: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58" },
};

export async function verifyStablecoinPayment({ txHash, chain = "base", payTo, minUsd = 19 }) {
  const cfg = CHAINS[chain];
  if (!cfg) throw new Error("Unsupported chain");
  const res = await fetch(cfg.rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [txHash] }),
  });
  const receipt = (await res.json())?.result;
  if (!receipt || receipt.status !== "0x1") return { verified: false };
  const target = payTo.toLowerCase();
  const tokens = [cfg.usdc, cfg.usdt].filter(Boolean).map((a) => a.toLowerCase());
  let units = 0n;
  for (const log of receipt.logs || []) {
    if (!tokens.includes(String(log.address).toLowerCase())) continue;
    if (String(log.topics?.[0] || "").toLowerCase() !== TRANSFER_TOPIC) continue;
    if (("0x" + String(log.topics?.[2] || "").slice(-40)).toLowerCase() !== target) continue;
    units += BigInt(log.data || "0x0");
  }
  const usd = Number(units) / 1e6;
  return { verified: usd + 1e-6 >= minUsd, usd };
}
`,
    },
    {
      name: "invoice-clauses.md",
      content: `# Audit-Ready Legal & Tax Clauses for Indie Builders

## 1. EU B2B Reverse Charge (Directive 2006/112/EC Art. 196)
> "VAT Reverse Charge applies pursuant to Article 196 of EU Council Directive 2006/112/EC. The recipient is liable for reporting and remitting VAT in their Member State."

## 2. Non-US Contractor Invoicing US Client (Form W-8BEN / W-8BEN-E)
> "All services were performed exclusively outside the United States. Signed IRS Form W-8BEN / W-8BEN-E is on file; no 30% US backup withholding applies."

## 3. Crypto Stablecoin Valuation & Settlement Proof (USDC / USDT)
> "Denominated in USD and settled 1:1 in USDC/USDT on EVM ChainID {chainId}. On-chain transaction hash {txHash} serves as immutable proof of settlement."
`,
    },
    {
      name: "batch-invoice.mjs",
      content: `#!/usr/bin/env node
import fs from "node:fs";
import { generateInvoicePdf } from "./pdf-engine.mjs";

const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Usage: node batch-invoice.mjs invoices.json");
  process.exit(1);
}
const list = JSON.parse(fs.readFileSync(inputPath, "utf8"));
for (const item of list) {
  const out = generateInvoicePdf(item);
  fs.writeFileSync(out.filename, out.buffer);
  console.log(\`Wrote \${out.filename} (\${out.byteLength} bytes, sha256=\${out.sha256.slice(0, 12)})\`);
}
`,
    },
    {
      name: "LICENSE",
      content: `MIT License — Copyright (c) 2026 GeWenbo (gewenbo.eth / psyverse.fun)`,
    },
  ];
}
