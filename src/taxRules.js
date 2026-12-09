/**
 * 28-Jurisdiction Digital Tax, VAT/GST Reverse-Charge, W-8BEN & Stripe Fee Comparison Engine.
 */

export const JURISDICTIONS = [
  { code: "US", name: "United States", region: "NA", taxName: "Sales Tax", standardRatePct: 0, digitalB2cRatePct: 0, b2bReverseCharge: false, thresholdNote: "No federal VAT; state economic nexus typically $100k or 200 txns/year.", currency: "USD" },
  { code: "DE", name: "Germany", region: "EU", taxName: "MwSt (VAT)", standardRatePct: 19, digitalB2cRatePct: 19, b2bReverseCharge: true, thresholdNote: "EU VAT OSS €10,000 cross-border B2C threshold; B2B uses Art. 196 Reverse Charge with valid USt-IdNr.", currency: "EUR" },
  { code: "FR", name: "France", region: "EU", taxName: "TVA (VAT)", standardRatePct: 20, digitalB2cRatePct: 20, b2bReverseCharge: true, thresholdNote: "EU OSS €10k B2C threshold; B2B reverse charge requires buyer FR VAT ID.", currency: "EUR" },
  { code: "NL", name: "Netherlands", region: "EU", taxName: "BTW (VAT)", standardRatePct: 21, digitalB2cRatePct: 21, b2bReverseCharge: true, thresholdNote: "EU OSS €10k B2C threshold; B2B BTW verlegd under Directive 2006/112/EC.", currency: "EUR" },
  { code: "IE", name: "Ireland", region: "EU", taxName: "VAT", standardRatePct: 23, digitalB2cRatePct: 23, b2bReverseCharge: true, thresholdNote: "23% standard VAT on B2C SaaS; B2B reverse charge applies with IE VAT number.", currency: "EUR" },
  { code: "ES", name: "Spain", region: "EU", taxName: "IVA (VAT)", standardRatePct: 21, digitalB2cRatePct: 21, b2bReverseCharge: true, thresholdNote: "21% IVA for domestic/EU OSS B2C; B2B reverse charge with ES NIF-IVA.", currency: "EUR" },
  { code: "IT", name: "Italy", region: "EU", taxName: "IVA (VAT)", standardRatePct: 22, digitalB2cRatePct: 22, b2bReverseCharge: true, thresholdNote: "22% IVA B2C; B2B reverse charge with Partita IVA (SdI e-invoicing for domestic).", currency: "EUR" },
  { code: "PL", name: "Poland", region: "EU", taxName: "VAT", standardRatePct: 23, digitalB2cRatePct: 23, b2bReverseCharge: true, thresholdNote: "23% VAT B2C; B2B reverse charge with PL NIP.", currency: "PLN" },
  { code: "SE", name: "Sweden", region: "EU", taxName: "Moms (VAT)", standardRatePct: 25, digitalB2cRatePct: 25, b2bReverseCharge: true, thresholdNote: "25% Moms B2C; B2B reverse charge with SE VAT ID.", currency: "SEK" },
  { code: "BE", name: "Belgium", region: "EU", taxName: "BTW/TVA", standardRatePct: 21, digitalB2cRatePct: 21, b2bReverseCharge: true, thresholdNote: "21% VAT B2C; B2B reverse charge with BE VAT number.", currency: "EUR" },
  { code: "AT", name: "Austria", region: "EU", taxName: "USt (VAT)", standardRatePct: 20, digitalB2cRatePct: 20, b2bReverseCharge: true, thresholdNote: "20% USt B2C; B2B reverse charge with AT UID.", currency: "EUR" },
  { code: "PT", name: "Portugal", region: "EU", taxName: "IVA (VAT)", standardRatePct: 23, digitalB2cRatePct: 23, b2bReverseCharge: true, thresholdNote: "23% mainland IVA B2C; B2B reverse charge with PT NIF.", currency: "EUR" },
  { code: "FI", name: "Finland", region: "EU", taxName: "ALV (VAT)", standardRatePct: 25.5, digitalB2cRatePct: 25.5, b2bReverseCharge: true, thresholdNote: "25.5% ALV B2C; B2B reverse charge with FI ALV number.", currency: "EUR" },
  { code: "DK", name: "Denmark", region: "EU", taxName: "Moms (VAT)", standardRatePct: 25, digitalB2cRatePct: 25, b2bReverseCharge: true, thresholdNote: "25% Moms B2C; B2B reverse charge with DK CVR/SE.", currency: "DKK" },
  { code: "EE", name: "Estonia", region: "EU", taxName: "Käibemaks (VAT)", standardRatePct: 22, digitalB2cRatePct: 22, b2bReverseCharge: true, thresholdNote: "22% VAT B2C (scheduled 24% Jul 2025); popular e-Residency B2B hub.", currency: "EUR" },
  { code: "RO", name: "Romania", region: "EU", taxName: "TVA (VAT)", standardRatePct: 19, digitalB2cRatePct: 19, b2bReverseCharge: true, thresholdNote: "19% TVA B2C; B2B reverse charge with RO CIF.", currency: "RON" },
  { code: "CZ", name: "Czechia", region: "EU", taxName: "DPH (VAT)", standardRatePct: 21, digitalB2cRatePct: 21, b2bReverseCharge: true, thresholdNote: "21% DPH B2C; B2B reverse charge with CZ DIČ.", currency: "CZK" },
  { code: "GB", name: "United Kingdom", region: "UK", taxName: "UK VAT", standardRatePct: 20, digitalB2cRatePct: 20, b2bReverseCharge: true, thresholdNote: "Zero registration threshold for overseas B2C digital sellers; B2B reverse charge with UK VAT ID.", currency: "GBP" },
  { code: "CH", name: "Switzerland", region: "EEA/CH", taxName: "MWST (VAT)", standardRatePct: 8.1, digitalB2cRatePct: 8.1, b2bReverseCharge: true, thresholdNote: "8.1% VAT; CHF 100k global turnover threshold for overseas digital B2C.", currency: "CHF" },
  { code: "NO", name: "Norway", region: "EEA/CH", taxName: "MVA (VOEC)", standardRatePct: 25, digitalB2cRatePct: 25, b2bReverseCharge: true, thresholdNote: "25% MVA; NOK 50k threshold for VOEC digital B2C.", currency: "NOK" },
  { code: "CA", name: "Canada", region: "NA", taxName: "GST/HST", standardRatePct: 5, digitalB2cRatePct: 5, b2bReverseCharge: true, thresholdNote: "5% federal GST (up to 15% HST in Atlantic provinces); CAD $30k threshold.", currency: "CAD" },
  { code: "AU", name: "Australia", region: "APAC", taxName: "GST", standardRatePct: 10, digitalB2cRatePct: 10, b2bReverseCharge: true, thresholdNote: "10% GST on digital B2C over AUD $75k; B2B with ABN is reverse-charged.", currency: "AUD" },
  { code: "SG", name: "Singapore", region: "APAC", taxName: "GST", standardRatePct: 9, digitalB2cRatePct: 9, b2bReverseCharge: true, thresholdNote: "9% GST; OVR regime applies above SGD 1M global + SGD 100k SG B2C.", currency: "SGD" },
  { code: "JP", name: "Japan", region: "APAC", taxName: "JCT", standardRatePct: 10, digitalB2cRatePct: 10, b2bReverseCharge: true, thresholdNote: "10% JCT; JPY 10M taxable threshold; B2B digital uses reverse charge.", currency: "JPY" },
  { code: "NZ", name: "New Zealand", region: "APAC", taxName: "GST", standardRatePct: 15, digitalB2cRatePct: 15, b2bReverseCharge: true, thresholdNote: "15% GST on remote B2C services above NZD $60k; B2B excluded with GST number.", currency: "NZD" },
  { code: "AE", name: "United Arab Emirates", region: "MENA", taxName: "VAT", standardRatePct: 5, digitalB2cRatePct: 5, b2bReverseCharge: true, thresholdNote: "5% VAT; zero-rated exports outside GCC when recipient is non-resident.", currency: "AED" },
  { code: "HK", name: "Hong Kong", region: "APAC", taxName: "VAT/GST", standardRatePct: 0, digitalB2cRatePct: 0, b2bReverseCharge: false, thresholdNote: "0% VAT/GST/Sales Tax; territorial profits tax on HK-sourced income only.", currency: "HKD" },
  { code: "CN", name: "China", region: "APAC", taxName: "VAT (Export 0%)", standardRatePct: 6, digitalB2cRatePct: 6, b2bReverseCharge: false, thresholdNote: "6% modern services VAT domestically; cross-border software/consulting exports qualify for 0% VAT exemption.", currency: "CNY" },
];

export function findJurisdiction(code) {
  const norm = String(code || "US").trim().toUpperCase();
  return JURISDICTIONS.find((j) => j.code === norm) || JURISDICTIONS[0];
}

export function listJurisdictions(region = "all") {
  const r = String(region || "all").trim().toUpperCase();
  if (r === "ALL") return JURISDICTIONS;
  return JURISDICTIONS.filter((j) => j.region.toUpperCase() === r);
}

/**
 * Compute deterministic tax treatment, mandatory legal clause, W-8BEN flag, and Stripe vs USDC fee math.
 */
export function evaluateInvoiceTaxAndFees({
  sellerCountry = "US",
  buyerCountry = "DE",
  buyerType = "B2B",
  buyerVatId = "",
  amount = 3000,
  currency = "USD",
} = {}) {
  const seller = findJurisdiction(sellerCountry);
  const buyer = findJurisdiction(buyerCountry);
  const numericAmount = Math.max(0, Number(amount) || 0);
  const type = String(buyerType || "B2B").toUpperCase() === "B2C" ? "B2C" : "B2B";
  const hasVatId = Boolean(String(buyerVatId || "").trim());
  const crossBorder = seller.code !== buyer.code;
  const bothEu = seller.region === "EU" && buyer.region === "EU";

  let taxRatePct = 0;
  let regime = "ZERO_RATED_EXPORT";
  let legalNote = "Zero-rated cross-border B2B services export.";

  if (!crossBorder) {
    taxRatePct = seller.standardRatePct;
    regime = taxRatePct > 0 ? "DOMESTIC_STANDARD_TAX" : "NO_FEDERAL_VAT";
    legalNote =
      taxRatePct > 0
        ? `Domestic supply in ${seller.name}: charge ${taxRatePct}% ${seller.taxName}.`
        : `${seller.name} has no federal VAT; check state/local sales tax nexus if applicable.`;
  } else if (type === "B2B" && buyer.b2bReverseCharge && (hasVatId || buyer.region !== "EU")) {
    taxRatePct = 0;
    regime = "REVERSE_CHARGE_B2B";
    legalNote = bothEu
      ? `VAT Reverse Charge (EU Directive 2006/112/EC Art. 196): Customer accounts for ${buyer.taxName} in ${buyer.name}.`
      : `Cross-border B2B supply to ${buyer.name}: Reverse charge / export zero-rated (${buyer.taxName} accounted by recipient).`;
  } else if (type === "B2B" && buyer.region === "EU" && !hasVatId) {
    taxRatePct = buyer.digitalB2cRatePct;
    regime = "EU_MISSING_VAT_ID_FALLBACK";
    legalNote = `Buyer VAT ID missing for ${buyer.name} B2B invoice; fallback to ${buyer.digitalB2cRatePct}% ${buyer.taxName} or collect valid EU VAT ID before payout.`;
  } else {
    taxRatePct = buyer.digitalB2cRatePct;
    regime = taxRatePct > 0 ? "DESTINATION_DIGITAL_TAX" : "ZERO_TAX_JURISDICTION";
    legalNote =
      taxRatePct > 0
        ? `Cross-border B2C digital supply to ${buyer.name}: ${taxRatePct}% ${buyer.taxName} applies above threshold (${buyer.thresholdNote})`
        : `${buyer.name} levies 0% digital VAT/GST (${buyer.thresholdNote})`;
  }

  const requiresW8Ben = seller.code !== "US" && buyer.code === "US" && type === "B2B";
  const w8benNote = requiresW8Ben
    ? "Non-US seller invoicing a US business: attach signed IRS Form W-8BEN / W-8BEN-E to prevent 30% backup withholding."
    : null;

  const taxAmount = Number(((numericAmount * taxRatePct) / 100).toFixed(2));
  const totalAmount = Number((numericAmount + taxAmount).toFixed(2));

  // Stripe Invoicing Starter (0.4%) + Card (2.9% + $0.30) + Cross-Border/FX (+1.5% + 1.0% if cross-border)
  const stripeInvoiceFeePct = 0.004;
  const stripeCardPct = crossBorder ? 0.044 : 0.029;
  const stripeTotalFees = Number(
    (totalAmount * (stripeInvoiceFeePct + stripeCardPct) + (totalAmount > 0 ? 0.3 : 0)).toFixed(2)
  );
  const baseUsdcNetworkFee = 0.01;
  const feeSavingsUsd = Number(Math.max(0, stripeTotalFees - baseUsdcNetworkFee).toFixed(2));

  const complianceChecks = [
    { id: "tax_regime", ok: regime !== "EU_MISSING_VAT_ID_FALLBACK", detail: legalNote },
    {
      id: "w8ben",
      ok: true,
      detail: w8benNote || "No W-8BEN required for this seller/buyer corridor.",
    },
    {
      id: "crypto_valuation",
      ok: true,
      detail: ["USDC", "USDT"].includes(String(currency).toUpperCase())
        ? "Stablecoin invoice includes 1:1 USD fiat valuation & Base/EVM txHash attribution slot."
        : `Fiat invoice denominated in ${String(currency).toUpperCase()}.`,
    },
  ];

  return {
    seller: { code: seller.code, name: seller.name, region: seller.region },
    buyer: { code: buyer.code, name: buyer.name, region: buyer.region, type, vatId: buyerVatId || null },
    subtotal: Number(numericAmount.toFixed(2)),
    taxName: buyer.taxName,
    taxRatePct,
    taxAmount,
    total: totalAmount,
    currency: String(currency || "USD").toUpperCase(),
    regime,
    legalNote,
    requiresW8Ben,
    w8benNote,
    feeComparison: {
      stripeInvoicingAndCardFeeUsd: stripeTotalFees,
      baseUsdcSettlementFeeUsd: baseUsdcNetworkFee,
      netSavingsUsd: feeSavingsUsd,
      annualSavingsAt4InvoicesPerMonthUsd: Number((feeSavingsUsd * 48).toFixed(2)),
    },
    complianceChecks,
  };
}
