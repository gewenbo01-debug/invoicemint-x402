/**
 * Machine-readable discovery documents & XML sitemap for InvoiceMint x402.
 */

import { GUIDE_SLUGS, PAY_TO_ADDRESS, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";

export function buildX402Discovery(baseUrl) {
  return {
    version: 2,
    service: SERVICE_ID,
    name: SERVICE_NAME,
    network: "eip155:8453",
    payTo: PAY_TO_ADDRESS,
    resources: [`${baseUrl}/api/invoice-pdf`],
    endpoints: [
      {
        path: "/api/invoice-pdf",
        method: "GET",
        priceUsd: PRICING.invoicePdfUsd,
        amountAtomic: PRICING.invoicePdfAtomic,
        description:
          "Deterministic A4 PDF 1.4 invoice & receipt generator (base64 + SHA-256) with 28-country VAT/W-8BEN compliance & Stripe fee audit ($0.005 Base USDC).",
      },
    ],
    freeEndpoints: ["/api/health", "/api/tax-rules", "/api/preview", "/api/invoice.pdf", "/api/kit-manifest", "/mcp"],
  };
}

export function buildOpenApiSpec(baseUrl) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-dependency deterministic A4 PDF invoice engine, 28-jurisdiction EU VAT/GST/W-8BEN compliance checker, Stripe fee savings audit, and $19 Billing Kit.",
      "x-guidance":
        "Use FREE GET /api/tax-rules or GET /api/preview for instant tax & fee calculations, or GET /api/invoice.pdf for browser download. Use PAID GET/POST /api/invoice-pdf ($0.005 Base USDC via x402) for machine-verified JSON + PDF base64 + SHA-256 receipts.",
      contact: {
        name: "GeWenbo (gewenbo.eth)",
        email: "gewenbo888@gmail.com",
        url: "https://psyverse.fun/payment",
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { operationId: "healthCheck", summary: "Service health", security: [], responses: { 200: { description: "OK" } } },
      },
      "/api/tax-rules": {
        get: {
          operationId: "listTaxRules",
          summary: "List 28 jurisdictions & calculate VAT/GST reverse charge, W-8BEN & Stripe fee savings",
          security: [],
          parameters: [
            { name: "sellerCountry", in: "query", required: false, schema: { type: "string" } },
            { name: "buyerCountry", in: "query", required: false, schema: { type: "string" } },
            { name: "buyerType", in: "query", required: false, schema: { type: "string" } },
            { name: "buyerVatId", in: "query", required: false, schema: { type: "string" } },
            { name: "amount", in: "query", required: false, schema: { type: "number" } },
          ],
          responses: { 200: { description: "Tax evaluation & jurisdiction matrix" } },
        },
      },
      "/api/preview": {
        get: {
          operationId: "previewInvoice",
          summary: "Free deterministic invoice tax audit & PDF metadata preview",
          security: [],
          parameters: [
            { name: "sellerCountry", in: "query", required: false, schema: { type: "string" } },
            { name: "buyerCountry", in: "query", required: false, schema: { type: "string" } },
            { name: "amount", in: "query", required: false, schema: { type: "number" } },
            { name: "currency", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: { 200: { description: "Preview JSON" } },
        },
      },
      "/api/invoice-pdf": {
        get: {
          operationId: "mintInvoicePdfPaid",
          summary: "Generate deterministic A4 PDF invoice (base64 + SHA-256 + compliance) ($0.005 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.invoicePdfUsd), currency: "USD" },
          },
          parameters: [
            { name: "sellerName", in: "query", required: false, schema: { type: "string" } },
            { name: "buyerName", in: "query", required: false, schema: { type: "string" } },
            { name: "sellerCountry", in: "query", required: false, schema: { type: "string" } },
            { name: "buyerCountry", in: "query", required: false, schema: { type: "string" } },
            { name: "buyerVatId", in: "query", required: false, schema: { type: "string" } },
            { name: "amount", in: "query", required: true, schema: { type: "number" } },
            { name: "currency", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            200: { description: "Deterministic A4 PDF base64 + SHA-256 + tax compliance" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/verify-tx": {
        post: {
          operationId: "verifyKitOrder",
          summary: "Verify 5-chain USDC/USDT txHash ($19 Kit) and issue download token",
          security: [],
          responses: { 200: { description: "Order verified and download token issued" } },
        },
      },
    },
  };
}

export function buildMcpDiscovery(baseUrl) {
  return {
    mcpVersion: "2024-11-05",
    name: SERVICE_NAME,
    serverId: SERVICE_ID,
    version: SERVICE_VERSION,
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    openapi: `${baseUrl}/openapi.json`,
    x402: `${baseUrl}/.well-known/x402.json`,
    tools: [
      "calculate_digital_tax",
      "generate_invoice_preview",
      "inspect_billing_kit",
      "mint_invoice_pdf_paid",
    ],
  };
}

export function buildLlmsTxt(baseUrl) {
  const guideLines = GUIDE_SLUGS.map((g) => `- ${g.title}: ${baseUrl}/guides/${g.slug}`);
  return `# ${SERVICE_NAME}

> Zero-dependency deterministic A4 PDF 1.4 invoice generator (<5ms, no headless browser), 28-jurisdiction VAT/GST/W-8BEN compliance checker & Stripe fee savings auditor.

## Free Endpoints & Tools
- Tax & Reverse-Charge Audit: ${baseUrl}/api/tax-rules?sellerCountry=US&buyerCountry=DE&buyerVatId=DE299881234&amount=3000
- Instant A4 PDF Download: ${baseUrl}/api/invoice.pdf?amount=3000&currency=USDC
- Remote MCP Endpoint (Streamable HTTP): ${baseUrl}/mcp
- Shareable Compliance Report: ${baseUrl}/report?sellerCountry=US&buyerCountry=DE&amount=3000
- README SVG Badge: ${baseUrl}/badge.svg?sellerCountry=US&buyerCountry=DE&amount=3000

## Paid Endpoints (x402 Base USDC)
- Deterministic A4 PDF JSON + Base64 + SHA-256 ($0.005 USDC): ${baseUrl}/api/invoice-pdf?amount=3000&currency=USDC
- OpenAPI Spec: ${baseUrl}/openapi.json
- x402 Discovery: ${baseUrl}/.well-known/x402.json

## Sovereign Billing Kit ($19 Digital Product)
- Instant 5-chain USDC/USDT Checkout: ${baseUrl}/#checkout
- All-16-Kit Bundle ($59 vs $384): https://sovereign-ai.psyverse.fun

## Programmatic Tax & Invoicing Guides
${guideLines.join("\n")}
`;
}

export function buildRobotsTxt(baseUrl) {
  return `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
}

export function buildSitemapXml(baseUrl) {
  const urls = ["/", ...GUIDE_SLUGS.map((g) => `/guides/${g.slug}`)];
  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${baseUrl}${u}</loc>
    <changefreq>weekly</changefreq>
    <priority>${u === "/" ? "1.0" : "0.8"}</priority>
  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}
