export const SERVICE_ID = "invoicemint-x402";
export const SERVICE_NAME = "InvoiceMint x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://invoicemint.psyverse.fun";
export const REPO_URL = "https://github.com/gewenbo01-debug/invoicemint-x402";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = "https://facilitator.payai.network";

export const LICENSE_SIGNING_SECRET =
  process.env.INVOICEMINT_LICENSE_SECRET || "invoicemint-x402-sovereign-billing-v1-secret";

export const PRICING = {
  invoicePdfUsd: 0.005,
  invoicePdfAtomic: "5000",
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    name: "Base",
    chainId: 8453,
    rpc: "https://base-rpc.publicnode.com",
    explorer: "https://basescan.org/tx/",
    decimals: 6,
    tokens: {
      USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    },
  },
  arbitrum: {
    id: "arbitrum",
    name: "Arbitrum One",
    chainId: 42161,
    rpc: "https://arb1.arbitrum.io/rpc",
    explorer: "https://arbiscan.io/tx/",
    decimals: 6,
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
  },
  polygon: {
    id: "polygon",
    name: "Polygon PoS",
    chainId: 137,
    rpc: "https://polygon-bor-rpc.publicnode.com",
    explorer: "https://polygonscan.com/tx/",
    decimals: 6,
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
  },
  ethereum: {
    id: "ethereum",
    name: "Ethereum Mainnet",
    chainId: 1,
    rpc: "https://ethereum-rpc.publicnode.com",
    explorer: "https://etherscan.io/tx/",
    decimals: 6,
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
  },
  optimism: {
    id: "optimism",
    name: "Optimism",
    chainId: 10,
    rpc: "https://mainnet.optimism.io",
    explorer: "https://optimism.etherscan.io/tx/",
    decimals: 6,
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
  },
};

export const GUIDE_SLUGS = [
  {
    slug: "stripe-invoice-fee-alternative",
    title: "Stripe Invoicing 0.4%–0.5% Fee + 2.9% Card Drain: Zero-Fee USDC & Direct Invoice Alternative (2026)",
    description:
      "Why Stripe Invoicing Starter/Plus plus international card FX drains 4.9%–6.2% on B2B invoices, and how deterministic PDF invoices paired with Base USDC or direct rails save $145+ per $3,000 invoice.",
    targetKeyword: "stripe invoice fee alternative",
  },
  {
    slug: "eu-vat-reverse-charge-saas-invoice",
    title: "EU VAT Reverse Charge SaaS Invoice Checklist: Mandatory Directive 2006/112/EC Fields",
    description:
      "Exact VAT ID verification, Article 196 reverse-charge legal wording, and B2B vs B2C VAT rate rules across Germany, France, Netherlands, Ireland, and 27 EU states.",
    targetKeyword: "eu vat reverse charge invoice",
  },
  {
    slug: "usdc-crypto-freelance-invoice-template",
    title: "USDC & Crypto Freelance Invoice Template: Audit-Ready Fields for Accounting & IRS",
    description:
      "What accountants require on USDC/USDT freelance invoices: fiat USD spot value, chain ID, txHash, wallet/ENS attribution, and deterministic PDF receipt hashes.",
    targetKeyword: "usdc crypto freelance invoice",
  },
  {
    slug: "w8ben-foreign-contractor-invoice",
    title: "Non-US Contractor Invoicing US Clients: W-8BEN & 30% Backup Withholding Checklist",
    description:
      "How overseas indie developers and agencies invoice US LLCs without triggering 30% IRS backup withholding or delayed AP payouts.",
    targetKeyword: "w8ben contractor invoice",
  },
  {
    slug: "x402-agent-receipt-pdf-api",
    title: "Machine-Readable + A4 PDF Receipts for Autonomous AI Agents (x402 + MCP Standard)",
    description:
      "How autonomous AI agents generate compliant A4 PDF invoices in <5ms without headless Chromium via HTTP 402 Base USDC micropayments.",
    targetKeyword: "pdf invoice api no headless browser",
  },
];
