/**
 * HTTP Router for InvoiceMint x402 (Vercel Serverless + Node HTTP).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CANONICAL_URL, GUIDE_SLUGS, PRICING, SERVICE_ID, SERVICE_VERSION } from "./config.js";
import {
  buildLlmsTxt,
  buildMcpDiscovery,
  buildOpenApiSpec,
  buildRobotsTxt,
  buildSitemapXml,
  buildX402Discovery,
} from "./discovery.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import { generateInvoicePdf } from "./pdfEngine.js";
import { evaluateInvoiceTaxAndFees, listJurisdictions } from "./taxRules.js";
import {
  buildZipBuffer,
  getKitManifest,
  verifyOnChainStablecoinOrder,
  verifyOrderToken,
} from "./txVerifier.js";
import {
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON_PATH = path.resolve(__dirname, "../public/icon.svg");
const OG_IMAGE_PATH = path.resolve(__dirname, "../public/og.png");

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (String(host).startsWith("127.0.0.1") || String(host).startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, HEAD",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Mcp-Session-Id",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function send(res, status, contentType, body, extraHeaders = {}, isHead = false) {
  res.writeHead(status, corsHeaders({ "Content-Type": contentType, ...extraHeaders }));
  res.end(isHead ? undefined : body);
}

function sendJson(res, status, data, extraHeaders = {}, isHead = false) {
  send(res, status, "application/json; charset=utf-8", JSON.stringify(data, null, 2), extraHeaders, isHead);
}

function sendHtml(res, status, html, isHead = false) {
  send(res, status, "text/html; charset=utf-8", html, {}, isHead);
}

function sendText(res, status, text, contentType = "text/plain; charset=utf-8", isHead = false) {
  send(res, status, contentType, text, {}, isHead);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function parseInvoiceParams(query = {}, body = {}) {
  return {
    ...query,
    ...body,
    amount: body.amount ?? query.amount ?? 3000,
  };
}

export async function routeRequest(req, res, deps = {}) {
  const rawMethod = (req.method || "GET").toUpperCase();
  const isHead = rawMethod === "HEAD";
  const method = isHead ? "GET" : rawMethod;

  if (rawMethod === "OPTIONS") {
    return send(res, 204, "text/plain; charset=utf-8", "");
  }

  const baseUrl = getBaseUrl(req);
  const urlObj = new URL(req.url || "/", baseUrl);
  const pathname = urlObj.pathname;
  const query = Object.fromEntries(urlObj.searchParams.entries());

  if (pathname === "/icon.svg" && method === "GET") {
    return sendText(res, 200, fs.readFileSync(ICON_PATH, "utf8"), "image/svg+xml; charset=utf-8", isHead);
  }

  if (pathname === "/og.png" && method === "GET" && fs.existsSync(OG_IMAGE_PATH)) {
    return send(res, 200, "image/png", fs.readFileSync(OG_IMAGE_PATH), {}, isHead);
  }

  if (pathname === "/api/health" && method === "GET") {
    return sendJson(res, 200, { ok: true, service: SERVICE_ID, version: SERVICE_VERSION, canonicalUrl: CANONICAL_URL }, {}, isHead);
  }

  if (pathname === "/api/tax-rules" && method === "GET") {
    const jurisdictions = listJurisdictions(query.region || "all");
    const evaluation = evaluateInvoiceTaxAndFees({
      sellerCountry: query.sellerCountry || "US",
      buyerCountry: query.buyerCountry || "DE",
      buyerType: query.buyerType || "B2B",
      buyerVatId: query.buyerVatId ?? "DE299881234",
      amount: query.amount ?? 3000,
      currency: query.currency || "USDC",
    });
    return sendJson(res, 200, { count: jurisdictions.length, jurisdictions, evaluation }, {}, isHead);
  }

  if (pathname === "/api/kit-manifest" && method === "GET") {
    return sendJson(res, 200, getKitManifest(), {}, isHead);
  }

  if (pathname === "/api/preview" && (method === "GET" || method === "POST")) {
    const body = method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const generated = generateInvoicePdf(parseInvoiceParams(query, body));
    const { buffer, pdfBase64, ...meta } = generated;
    return sendJson(
      res,
      200,
      {
        ...meta,
        taxEval: generated.invoice.taxEval,
        pdfHeader: buffer.slice(0, 8).toString("utf8"),
      },
      {},
      isHead
    );
  }

  if (pathname === "/api/invoice.pdf" && (method === "GET" || method === "POST")) {
    const body = method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const generated = generateInvoicePdf(parseInvoiceParams(query, body));
    return send(
      res,
      200,
      "application/pdf",
      generated.buffer,
      { "Content-Disposition": `attachment; filename="${generated.filename}"` },
      isHead
    );
  }

  if (pathname === "/api/invoice-pdf" && (method === "GET" || method === "POST")) {
    const resourceUrl = `${baseUrl}/api/invoice-pdf`;
    const description = "Deterministic A4 PDF 1.4 invoice & receipt generator ($0.005 Base USDC)";
    const payBody = buildPaymentRequiredBody({
      amountAtomic: PRICING.invoicePdfAtomic,
      resourceUrl,
      description,
    });

    if (!extractPaymentHeader(req.headers || {})) {
      return sendJson(res, 402, payBody, { "PAYMENT-REQUIRED": encodeBase64Json(payBody) }, isHead);
    }

    try {
      const body = method === "POST" ? await readJsonBody(req) : {};
      const input = parseInvoiceParams(query, body);
      const settled = await verifyAndSettleX402({
        headers: req.headers || {},
        amountAtomic: PRICING.invoicePdfAtomic,
        resourceUrl,
        description,
        preVerifyFn: async () => {
          if (Number(input.amount) <= 0 || Number.isNaN(Number(input.amount))) {
            throw new Error("Invoice amount must be a positive number.");
          }
        },
        fetchFn: deps.fetchFn,
      });

      if (!settled.ok) {
        return sendJson(
          res,
          402,
          { ...payBody, reason: settled.reason },
          { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
          isHead
        );
      }

      const generated = generateInvoicePdf(input);
      const { buffer, ...payload } = generated;
      const settleB64 = encodeBase64Json(settled.settlement);
      return sendJson(
        res,
        200,
        { service: SERVICE_ID, settlement: settled.settlement, ...payload },
        { "PAYMENT-RESPONSE": settleB64, "X-PAYMENT-RESPONSE": settleB64 },
        isHead
      );
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/verify-tx" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const result = await verifyOnChainStablecoinOrder({
        txHash: body.txHash,
        chain: body.chain || "base",
        minAmountUsd: PRICING.kitUsd,
        fetchFn: deps.fetchFn,
      });
      return sendJson(res, result.verified ? 200 : 400, result, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { verified: false, error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/download-kit" && method === "GET") {
    const check = verifyOrderToken(query.token);
    if (!check.valid) {
      return sendJson(res, 403, { error: `Invalid or expired download token (${check.reason}).` }, {}, isHead);
    }
    const zip = buildZipBuffer();
    return send(
      res,
      200,
      "application/zip",
      zip,
      { "Content-Disposition": 'attachment; filename="invoicemint-billing-kit-v1.0.zip"' },
      isHead
    );
  }

  if (pathname === "/mcp" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const out = await handleMcpRequest({ body, headers: req.headers || {}, baseUrl }, deps);
      if (out.status === 204) {
        return send(res, 204, "text/plain; charset=utf-8", "");
      }
      return sendJson(res, out.status, out.body, out.headers || {}, false);
    } catch (err) {
      return sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } });
    }
  }

  if (pathname === "/.well-known/x402.json" && method === "GET") {
    return sendJson(res, 200, buildX402Discovery(baseUrl), {}, isHead);
  }
  if (pathname === "/.well-known/mcp.json" && method === "GET") {
    return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
  }
  if (pathname === "/openapi.json" && method === "GET") {
    return sendJson(res, 200, buildOpenApiSpec(baseUrl), {}, isHead);
  }
  if (pathname === "/llms.txt" && method === "GET") {
    return sendText(res, 200, buildLlmsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }
  if (pathname === "/robots.txt" && method === "GET") {
    return sendText(res, 200, buildRobotsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }
  if (pathname === "/sitemap.xml" && method === "GET") {
    return sendText(res, 200, buildSitemapXml(baseUrl), "application/xml; charset=utf-8", isHead);
  }

  if (pathname === "/badge.svg" && method === "GET") {
    const taxEval = evaluateInvoiceTaxAndFees({
      sellerCountry: query.sellerCountry || "US",
      buyerCountry: query.buyerCountry || "DE",
      buyerType: query.buyerType || "B2B",
      buyerVatId: query.buyerVatId ?? "DE299881234",
      amount: query.amount ?? 3000,
      currency: query.currency || "USDC",
    });
    return sendText(res, 200, renderBadgeSvg(taxEval), "image/svg+xml; charset=utf-8", isHead);
  }

  if (pathname === "/report" && method === "GET") {
    const generated = generateInvoicePdf(parseInvoiceParams(query));
    return sendHtml(res, 200, renderReportPage(generated.invoice.taxEval, generated), isHead);
  }

  if (pathname.startsWith("/guides/") && method === "GET") {
    const slug = pathname.slice("/guides/".length).replace(/\/$/, "");
    const guide = GUIDE_SLUGS.find((g) => g.slug === slug);
    if (!guide) return sendJson(res, 404, { error: "Guide not found" }, {}, isHead);
    return sendHtml(res, 200, renderGuidePage(guide), isHead);
  }

  if (pathname === "/" && method === "GET") {
    return sendHtml(res, 200, renderHomePage(), isHead);
  }

  return sendJson(res, 404, { error: "Not found", path: pathname }, {}, isHead);
}
