# B2B Browser Audit Extensions (Manifest V3)

Three lightweight, open-source, zero-tracker **Manifest V3** browser extensions built for agencies, deliverability engineers, SEO/AEO auditors, and Shopify operators. Packaged cleanly for **Microsoft Edge Add-ons**, **Mozilla Firefox Add-ons (AMO)**, and **Chrome / Chromium** browsers.

| Extension | What It Does (1-Click on Active Tab) | Permissions (Least-Privilege) | Network Footprint |
| :--- | :--- | :--- | :--- |
| **[`aeopulse-inspector-mv3`](./extensions/aeopulse-inspector-mv3/)** | Inspects AI citation readiness: AEO grade, `/llms.txt` & `/llms-full.txt` status, AI crawler blocks (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `CCBot`), JSON-LD schema, and 1-click starter `/llms.txt` copy. | `activeTab` + `https://sites.silentdirectivellc.com/*` | On-click domain lookup only |
| **[`dmarc-quick-mv3`](./extensions/dmarc-quick-mv3/)** | Audits SPF (with 10-lookup RFC 7208 counter), DKIM selectors, DMARC enforcement policy, MX provider, MTA-STS, BIMI, DNSBL status, and generates 1-click copy-paste DNS fix records. | `activeTab` + `https://sites.silentdirectivellc.com/*` | On-click domain lookup only |
| **[`shopify-stack-xray-mv3`](./extensions/shopify-stack-xray-mv3/)** | 100% client-side DOM & script X-Ray detecting Shopify theme (name, ID, OS 2.0 sections) plus **Klaviyo**, **Gorgias**, **Yotpo**, **Recharge**, **Attentive**, **Postscript**, **Triple Whale**, and **Meta Pixel / CAPI** signals. | `activeTab`, `scripting` (**zero** `host_permissions`) | **Zero network calls** (100% local) |

---

## Security & Store-Compliance Highlights

- **Strict Manifest V3** across Microsoft Edge, Mozilla Firefox (`109+`, including mandatory `browser_specific_settings.gecko.data_collection_permissions`), and Google Chrome / Brave / Arc.
- **Zero permission creep:** No `<all_urls>`, no `tabs`, no `cookies`, no `webRequest`, no background service workers, no persistent content scripts.
- **Zero trackers & zero unsafe DOM injection:** No `eval()`, no `innerHTML` assignments, no inline `<script>` blocks, no third-party analytics.
- **FTC 16 CFR Part 255 transparency:** Commercial links inside `shopify-stack-xray-mv3` to [`bm16-calcembed.pages.dev`](https://bm16-calcembed.pages.dev/) carry explicit inline FTC disclosure.

---

## Quick Local Install (Edge, Chrome, Brave, Firefox)

### Microsoft Edge / Google Chrome / Brave
1. Clone this repository or download the store-ready ZIP from [`releases/`](./releases/).
2. Open `edge://extensions` (or `chrome://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and select one of:
   - `extensions/aeopulse-inspector-mv3`
   - `extensions/dmarc-quick-mv3`
   - `extensions/shopify-stack-xray-mv3`

### Mozilla Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**
3. Select the `manifest.json` file inside any of the three `extensions/*/` folders (or install the signed `.xpi` once published on AMO).

---

## Companion Tools & Pro Packs

- **AEOPulse Web Auditor & $79 One-Time 50-Page Agency Audit Pass:** https://sites.silentdirectivellc.com/aeopulse/
- **DMARC Stack Audit & $29 One-Time 500-Domain Bulk Agency Pack:** https://sites.silentdirectivellc.com/dmarc/
- **CalcEmbed Agency ROI Calculators & BrokerBridge CFO Audit Hub:** https://bm16-calcembed.pages.dev/ *(FTC 16 CFR Part 255: operated by Silent Directive LLC; featured partner introductions may earn a referral commission at no extra cost to you.)*

---

## Privacy & License

- Privacy Policy: [PRIVACY.md](./PRIVACY.md)
- License: [MIT](./LICENSE) — Copyright (c) 2026 Silent Directive LLC
