# InvoiceMint x402 · 确定性 A4 PDF 发票与跨境税务合规引擎

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-invoicemint-x402-e5e13491/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-invoicemint-x402-e5e13491)

Zero-dependency pure-Node A4 PDF 1.4 invoice generator (<5ms, zero Chromium), 28-jurisdiction EU VAT/GST/W-8BEN compliance engine, Stripe fee savings calculator, `$19` Sovereign Billing Kit ZIP, local `stdio`/remote Streamable HTTP MCP, and `$0.005` Base USDC x402 API.

## Links

- **Live:** [invoicemint.psyverse.fun](https://invoicemint.psyverse.fun)
- **Bundle Hub:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/invoicemint-x402](https://github.com/gewenbo01-debug/invoicemint-x402)
- **MCP Endpoint:** `https://invoicemint.psyverse.fun/mcp`
- **x402 Paid Endpoint:** `https://invoicemint.psyverse.fun/api/invoice-pdf` (`$0.005` Base USDC)

## Quick CLI / Local MCP

```bash
# Generate a compliant A4 PDF locally
npx -y github:gewenbo01-debug/invoicemint-x402 --pdf --amount 3000 --buyer DE

# Audit 28-jurisdiction reverse-charge VAT & Stripe fee drain
npx -y github:gewenbo01-debug/invoicemint-x402 --tax US DE 3000

# Run as local stdio MCP server in Claude Desktop / Cursor
npx -y github:gewenbo01-debug/invoicemint-x402 --stdio
```

## About

Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun).
