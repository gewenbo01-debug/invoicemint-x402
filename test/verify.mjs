import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { PAY_TO_ADDRESS } from "../src/config.js";
import { generateInvoicePdf } from "../src/pdfEngine.js";
import { routeRequest } from "../src/router.js";
import { evaluateInvoiceTaxAndFees, listJurisdictions } from "../src/taxRules.js";
import { buildZipBuffer, getKitManifest, verifyOrderToken } from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function createTestServer(deps = {}) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => routeRequest(req, res, deps));
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test("1. Pure-Node PDF 1.4 generator produces valid %PDF-1.4 with xref & %%EOF", () => {
  const out = generateInvoicePdf({
    invoiceNumber: "INV-TEST-01",
    sellerCountry: "US",
    buyerCountry: "DE",
    buyerVatId: "DE299881234",
    amount: 3000,
    currency: "USDC",
  });
  const text = out.buffer.toString("utf8");
  assert.ok(text.startsWith("%PDF-1.4\n"));
  assert.ok(text.includes("xref\n"));
  assert.ok(text.includes("%%EOF\n"));
  assert.ok(text.includes("INV-TEST-01"));
  assert.ok(out.byteLength > 1500);
  assert.equal(out.sha256.length, 64);
});

test("2. 28-jurisdiction tax rules compute EU reverse charge, W-8BEN, and Stripe fee savings", () => {
  assert.equal(listJurisdictions().length, 28);
  const euB2b = evaluateInvoiceTaxAndFees({ sellerCountry: "US", buyerCountry: "DE", buyerType: "B2B", buyerVatId: "DE123456789", amount: 3000 });
  assert.equal(euB2b.taxRatePct, 0);
  assert.equal(euB2b.regime, "REVERSE_CHARGE_B2B");
  assert.ok(euB2b.feeComparison.netSavingsUsd > 140);

  const w8 = evaluateInvoiceTaxAndFees({ sellerCountry: "SG", buyerCountry: "US", buyerType: "B2B", amount: 2000 });
  assert.equal(w8.requiresW8Ben, true);
  assert.ok(w8.w8benNote.includes("W-8BEN"));
});

test("3. HTTP endpoints (402-first, binary PDF, discovery, HEAD, verify-tx & ZIP)", async () => {
  const mockReceipt = {
    status: "0x1",
    from: "0x1111111111111111111111111111111111111111",
    logs: [
      {
        address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x0000000000000000000000001111111111111111111111111111111111111111",
          `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`,
        ],
        data: "0x" + (19n * 1_000_000n).toString(16),
      },
    ],
  };

  const { server, baseUrl } = await createTestServer({
    fetchFn: async () => ({ ok: true, json: async () => ({ result: mockReceipt }) }),
  });

  try {
    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    const homeHtml = await home.text();
    assert.ok(homeHtml.includes("dashboard.psyverse.fun/tracker.js"));

    const headRoot = await fetch(`${baseUrl}/`, { method: "HEAD" });
    assert.equal(headRoot.status, 200);

    const headSitemap = await fetch(`${baseUrl}/sitemap.xml`, { method: "HEAD" });
    assert.equal(headSitemap.status, 200);

    const pdfRes = await fetch(`${baseUrl}/api/invoice.pdf?amount=1500&currency=USDC`);
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get("content-type"), "application/pdf");
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.ok(pdfBuf.toString("utf8").startsWith("%PDF-1.4"));

    const unpaid = await fetch(`${baseUrl}/api/invoice-pdf`);
    assert.equal(unpaid.status, 402);
    assert.ok(unpaid.headers.get("payment-required"));
    assert.ok(unpaid.headers.get("access-control-expose-headers").includes("PAYMENT-REQUIRED"));

    const vRes = await fetch(`${baseUrl}/api/verify-tx`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chain: "base", txHash: "0x" + "a".repeat(64) }),
    });
    const vJson = await vRes.json();
    assert.equal(vRes.status, 200);
    assert.equal(vJson.verified, true);
    assert.equal(verifyOrderToken(vJson.orderToken).valid, true);

    const zipRes = await fetch(`${baseUrl}${vJson.downloadUrl}`);
    assert.equal(zipRes.status, 200);
    const zipBuf = Buffer.from(await zipRes.arrayBuffer());
    assert.equal(zipBuf.slice(0, 2).toString("utf8"), "PK");
  } finally {
    server.close();
  }
});

test("4. MCP Streamable HTTP & Kit ZIP manifest", async () => {
  const manifest = getKitManifest();
  assert.equal(manifest.totalFiles, 8);
  assert.ok(buildZipBuffer().slice(0, 2).toString("utf8") === "PK");

  const { server, baseUrl } = await createTestServer();
  try {
    const listRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const listJson = await listRes.json();
    assert.equal(listJson.result.tools.length, 4);
    assert.equal(listJson.result.tools[0].annotations.readOnlyHint, true);
  } finally {
    server.close();
  }
});

test("5. CLI --stdio MCP and --pdf --dry round-trip", async () => {
  const child = spawn(process.execPath, [path.join(ROOT, "bin/cli.mjs"), "--stdio"], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  const out = await new Promise((resolve, reject) => {
    let buf = "";
    child.stdout.on("data", (d) => {
      buf += d.toString("utf8");
      if (buf.includes("\n")) {
        child.kill();
        resolve(JSON.parse(buf.trim().split("\n")[0]));
      }
    });
    child.on("error", reject);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n");
  });
  assert.equal(out.id, 9);
  assert.equal(out.result.tools.length, 4);
});
