/**
 * Streamable HTTP & stdio MCP Server for InvoiceMint x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import { generateInvoicePdf } from "./pdfEngine.js";
import { evaluateInvoiceTaxAndFees, listJurisdictions } from "./taxRules.js";
import { getKitManifest } from "./txVerifier.js";
import { buildPaymentRequiredBody, encodeBase64Json, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "calculate_digital_tax",
    description:
      "Evaluate VAT/GST reverse charge (EU Directive 2006/112/EC Art. 196), W-8BEN backup withholding risk, and Stripe Invoicing vs Base USDC fee savings across 28 jurisdictions.",
    annotations: {
      title: "Calculate Cross-Border Digital Tax & Fee Savings",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        sellerCountry: { type: "string", description: "Seller ISO2 country code (e.g. US, DE, GB, SG)" },
        buyerCountry: { type: "string", description: "Buyer ISO2 country code (e.g. DE, US, FR, JP)" },
        buyerType: { type: "string", enum: ["B2B", "B2C"], description: "Customer type" },
        buyerVatId: { type: "string", description: "Buyer VAT/Tax ID if B2B" },
        amount: { type: "number", description: "Invoice subtotal in currency" },
        currency: { type: "string", description: "Currency code (USD, EUR, GBP, USDC, USDT)" },
      },
      required: ["amount"],
    },
  },
  {
    name: "generate_invoice_preview",
    description:
      "Generate a deterministic A4 PDF 1.4 invoice summary, compliance checks, SHA-256 fingerprint, and PDF byte size in <5ms with zero Chromium dependencies.",
    annotations: {
      title: "Generate Deterministic A4 Invoice Preview",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        invoiceNumber: { type: "string" },
        sellerName: { type: "string" },
        buyerName: { type: "string" },
        sellerCountry: { type: "string" },
        buyerCountry: { type: "string" },
        buyerVatId: { type: "string" },
        itemDescription: { type: "string" },
        amount: { type: "number" },
        currency: { type: "string" },
        txHash: { type: "string" },
      },
      required: ["amount"],
    },
  },
  {
    name: "inspect_billing_kit",
    description:
      "Inspect the exact file manifest, line counts, and 5-chain USDC/USDT checkout details for the $19 InvoiceMint Sovereign Billing Kit ZIP.",
    annotations: {
      title: "Inspect $19 Sovereign Billing Kit Manifest",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "mint_invoice_pdf_paid",
    description:
      "Mint a complete deterministic A4 PDF 1.4 invoice binary (returned as base64 + SHA-256 + compliance audit) via Base USDC x402 ($0.005 per call).",
    annotations: {
      title: "Mint Full A4 PDF Invoice (x402 Paid)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        invoiceNumber: { type: "string" },
        sellerName: { type: "string" },
        buyerName: { type: "string" },
        sellerCountry: { type: "string" },
        buyerCountry: { type: "string" },
        buyerVatId: { type: "string" },
        itemDescription: { type: "string" },
        amount: { type: "number" },
        currency: { type: "string" },
        txHash: { type: "string" },
      },
      required: ["amount"],
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }, deps = {}) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return { status: 204, body: null };
  }

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method !== "tools/call") {
    return { status: 404, body: jsonRpcError(id, -32601, `Unknown MCP method: ${method}`) };
  }

  const toolName = params?.name;
  const args = params?.arguments || {};

  try {
    if (toolName === "calculate_digital_tax") {
      const evaluation = evaluateInvoiceTaxAndFees(args);
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify({ jurisdictionsSupported: listJurisdictions().length, evaluation }, null, 2),
            },
          ],
        }),
      };
    }

    if (toolName === "generate_invoice_preview") {
      const generated = generateInvoicePdf(args);
      const { buffer, pdfBase64, ...summary } = generated;
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify({ ...summary, pdfHeader: buffer.slice(0, 8).toString("utf8") }, null, 2) }],
        }),
      };
    }

    if (toolName === "inspect_billing_kit") {
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(getKitManifest(), null, 2) }],
        }),
      };
    }

    if (toolName === "mint_invoice_pdf_paid") {
      const resourceUrl = `${baseUrl}/api/invoice-pdf`;
      const description = "Deterministic A4 PDF 1.4 invoice & receipt generator ($0.005 Base USDC)";
      const hasSig = Boolean(extractPaymentHeader(headers));
      if (!hasSig) {
        const payBody = buildPaymentRequiredBody({
          amountAtomic: PRICING.invoicePdfAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 402,
          headers: { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
          body: jsonRpcError(id, 402, "x402 payment required ($0.005 Base USDC)", payBody),
        };
      }

      const settled = await verifyAndSettleX402({
        headers,
        amountAtomic: PRICING.invoicePdfAtomic,
        resourceUrl,
        description,
        fetchFn: deps.fetchFn,
      });

      if (!settled.ok) {
        const payBody = buildPaymentRequiredBody({
          amountAtomic: PRICING.invoicePdfAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 402,
          headers: { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
          body: jsonRpcError(id, 402, settled.reason, payBody),
        };
      }

      const generated = generateInvoicePdf(args);
      const { buffer, ...payload } = generated;
      const settleB64 = encodeBase64Json(settled.settlement);
      return {
        status: 200,
        headers: { "PAYMENT-RESPONSE": settleB64, "X-PAYMENT-RESPONSE": settleB64 },
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify({ service: SERVICE_ID, settlement: settled.settlement, ...payload }, null, 2) }],
        }),
      };
    }

    return { status: 404, body: jsonRpcError(id, -32601, `Unknown tool: ${toolName}`) };
  } catch (err) {
    return { status: 400, body: jsonRpcError(id, -32602, err.message) };
  }
}
