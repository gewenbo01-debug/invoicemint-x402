/**
 * x402 Payment Required (v2 + v1) verification and settlement via PayAI Facilitator on Base Mainnet.
 */

import { BASE_USDC_ADDRESS, FACILITATOR_URL, PAYMENT_PORTAL, PAY_TO_ADDRESS } from "./config.js";

export function buildPaymentRequirements({ amountAtomic, resourceUrl, description }) {
  return {
    scheme: "exact",
    network: "eip155:8453",
    amount: String(amountAtomic),
    asset: BASE_USDC_ADDRESS,
    payTo: PAY_TO_ADDRESS,
    maxTimeoutSeconds: 120,
    extra: {
      name: "USD Coin",
      version: "2",
      resource: resourceUrl,
      description,
    },
  };
}

export function buildPaymentRequiredBody({ amountAtomic, resourceUrl, description }) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const priceUsd = (Number(amountAtomic) / 1e6).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");

  return {
    x402Version: 2,
    error: "Payment Required",
    message: `This endpoint requires $${priceUsd} USDC on Base (eip155:8453) via x402.`,
    resource: {
      url: resourceUrl,
      description,
      mimeType: "application/json",
    },
    accepts: [requirements],
    extensions: {
      bazaar: {
        name: "InvoiceMint x402",
        discoverable: true,
        category: "finance",
        tags: ["invoice-pdf", "vat", "reverse-charge", "billing", "mcp", "x402", "base-usdc"],
        info: {
          input: {
            type: "http",
            method: "GET",
            queryParams: {
              sellerName: "GeWenbo Studio",
              buyerName: "Acme GmbH",
              sellerCountry: "US",
              buyerCountry: "DE",
              buyerVatId: "DE299881234",
              amount: "3000",
              currency: "USDC",
            },
            headers: {
              "PAYMENT-SIGNATURE": "x402 EIP-3009 USDC payment signature (Base mainnet)",
            },
          },
          output: {
            type: "json",
            example: {
              invoiceNumber: "INV-2026-0042",
              filename: "inv-2026-0042.pdf",
              byteLength: 2140,
              sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
              pdfBase64: "JVBERi0xLjQK...",
              taxEval: { taxRatePct: 0, regime: "REVERSE_CHARGE_B2B", feeComparison: { netSavingsUsd: 144.29 } },
            },
          },
        },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: {
                method: { type: "string", const: "GET" },
                queryParams: {
                  type: "object",
                  properties: {
                    sellerName: { type: "string", description: "Seller / Studio legal name" },
                    buyerName: { type: "string", description: "Buyer / Client legal name" },
                    sellerCountry: { type: "string", description: "Seller ISO2 country code (e.g. US, DE, SG)" },
                    buyerCountry: { type: "string", description: "Buyer ISO2 country code (e.g. DE, GB, US)" },
                    buyerVatId: { type: "string", description: "Buyer VAT/Tax ID for B2B reverse charge" },
                    amount: { type: "string", description: "Subtotal invoice amount" },
                    currency: { type: "string", description: "Currency code (USD, EUR, GBP, USDC, USDT)" },
                  },
                  required: ["amount"],
                },
              },
              required: ["method", "queryParams"],
            },
            output: {
              type: "object",
              properties: {
                type: { type: "string", const: "json" },
                example: { type: "object" },
              },
            },
          },
        },
      },
    },
    human_fallback: {
      payment_portal: PAYMENT_PORTAL,
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      note: "For the $19 InvoiceMint Sovereign Billing Kit ZIP, visit https://invoicemint.psyverse.fun/#checkout or https://psyverse.fun/payment.",
    },
  };
}

export function encodeBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function extractPaymentHeader(headers, meta = null) {
  const rawV2 = headers["payment-signature"] || headers["PAYMENT-SIGNATURE"];
  const rawV1 = headers["x-payment"] || headers["X-PAYMENT"];
  const raw = rawV2 || rawV1;
  if (!raw) return null;
  try {
    const json = Buffer.from(String(raw).trim(), "base64").toString("utf8");
    return { version: rawV2 ? 2 : 1, payload: JSON.parse(json), raw };
  } catch {
    if (meta) meta.parseError = true;
    return null;
  }
}

export async function verifyAndSettleX402({
  headers,
  amountAtomic,
  resourceUrl,
  description,
  preVerifyFn = null,
  facilitatorUrl = FACILITATOR_URL,
  fetchFn = fetch,
}) {
  const meta = { parseError: false };
  const extracted = extractPaymentHeader(headers, meta);
  if (!extracted) {
    return { ok: false, status: 402, reason: meta.parseError ? "invalid_payment_header" : "missing_payment" };
  }

  if (preVerifyFn) {
    await preVerifyFn();
  }

  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const payload = extracted.payload;
  const version = Number(payload?.x402Version || extracted.version || 2);
  const normalizedPayload =
    version === 2 && payload && typeof payload === "object" && !payload.accepted
      ? { ...payload, x402Version: 2, accepted: requirements }
      : payload;
  const paymentRequirements =
    version === 1
      ? {
          scheme: "exact",
          network: "base",
          maxAmountRequired: String(amountAtomic),
          resource: resourceUrl,
          description,
          mimeType: "application/json",
          payTo: PAY_TO_ADDRESS,
          maxTimeoutSeconds: 120,
          asset: BASE_USDC_ADDRESS,
          extra: { name: "USD Coin", version: "2" },
        }
      : requirements;
  const body = {
    x402Version: version,
    paymentPayload: normalizedPayload,
    paymentRequirements,
  };

  const verifyRes = await fetchFn(`${facilitatorUrl}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const verifyData = await verifyRes.json().catch(() => ({}));
  if (!verifyRes.ok || !verifyData.isValid) {
    return {
      ok: false,
      status: 402,
      reason: verifyData.invalidReason || "payment_verification_failed",
      details: verifyData,
    };
  }

  const settleRes = await fetchFn(`${facilitatorUrl}/settle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const settleData = await settleRes.json().catch(() => ({}));
  if (!settleRes.ok || !settleData.success) {
    return {
      ok: false,
      status: 402,
      reason: settleData.errorReason || "payment_settlement_failed",
      details: settleData,
    };
  }

  return { ok: true, settlement: settleData, payer: verifyData.payer || settleData.payer || "" };
}
