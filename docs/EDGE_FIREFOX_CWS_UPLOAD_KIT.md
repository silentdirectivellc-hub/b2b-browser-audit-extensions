# Edge Add-ons ($0), Firefox AMO ($0) & Chrome Web Store ($5 Optional) Upload Kit

> Built & verified deterministically by `tools/bm7_extensions/build_and_test_extensions.py`.
> Cash required for Microsoft Edge Add-ons + Firefox AMO + Open-Source GitHub: **$0.00**.
> Optional Chrome Web Store developer registration ($5 one-time) waits until post-Rung-1 revenue.

## 1. Packaged Release Artifacts (`data/bm7_extensions/`)

| Slug | Store Name | ZIP Artifact | Size | SHA256 (prefix) |
| :--- | :--- | :--- | ---: | :--- |
| `aeopulse-inspector-mv3` | `AEOPulse Inspector — AI Search & llms.txt` | `aeopulse-inspector-mv3-v1.0.0.zip` | 23,329 B | `ad3d79ed7f576a2b...` |
| `dmarc-quick-mv3` | `DMARC Quick Audit — SPF, DKIM & DNS Fix` | `dmarc-quick-mv3-v1.0.0.zip` | 23,761 B | `320114c5cfeae957...` |
| `shopify-stack-xray-mv3` | `Shopify Stack X-Ray — Theme & App Detector` | `shopify-stack-xray-mv3-v1.0.0.zip` | 22,405 B | `9f447803d765f762...` |

### Full SHA256 Checksums
```text
ad3d79ed7f576a2b32049aa0a99f6ec1df62b0ab36a032dfedae7f3aab507c82  data/bm7_extensions/aeopulse-inspector-mv3-v1.0.0.zip
320114c5cfeae9577febdf9c7e33a134250c1641169781a3a0d85bc84cd178af  data/bm7_extensions/dmarc-quick-mv3-v1.0.0.zip
9f447803d765f7620a4d7960b10ba4839b3dfc0b154118fe707d6f922ba11352  data/bm7_extensions/shopify-stack-xray-mv3-v1.0.0.zip
```

## 2. Store Submission Portals & Priority Order

1. **Microsoft Edge Add-ons ($0.00 developer account):** https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview
   - Upload each ZIP directly (root `manifest.json`, MV3 compliant, zero broad `<all_urls>` permissions).
   - Privacy Policy URL: `https://github.com/silentdirectivellc-hub/b2b-browser-audit-extensions/blob/main/PRIVACY.md`
   - Support / Homepage URL: `https://github.com/silentdirectivellc-hub/b2b-browser-audit-extensions`
2. **Mozilla Firefox AMO ($0.00 developer account):** https://addons.mozilla.org/en-US/developers/addon/submit/distribution
   - All 3 manifests include valid `browser_specific_settings.gecko.id` and mandatory 2025/2026 `data_collection_permissions` declarations.
   - Zero obfuscation, zero minification, zero `innerHTML` or `eval` — passes `addons-linter` cleanly without source-bundle hoops.
3. **Chrome Web Store ($5 one-time fee — OPTIONAL after Rung 1 cash):** https://chrome.google.com/webstore/devconsole
   - Identical ZIPs work out of the box (Chromium safely ignores `browser_specific_settings`).

## 3. Ready-to-Paste Store Listings & Permission Justifications

### Extension 1 — AEOPulse Inspector (`aeopulse-inspector-mv3-v1.0.0.zip`)
- **Name:** `AEOPulse Inspector — AI Search & llms.txt`
- **Category:** Developer Tools (Edge/CWS) / Web Development (AMO)
- **Short Description:** 1-click AI citation grade, `/llms.txt` check, AI crawler rules (`GPTBot`, `ClaudeBot`, `PerplexityBot`), and JSON-LD audit for any site.
- **Permissions Justification:**
  - `activeTab`: Reads the hostname of the currently active tab ONLY when the user clicks the extension icon.
  - `host_permissions` (`https://sites.silentdirectivellc.com/*`): Calls the live AEOPulse audit endpoint (`https://sites.silentdirectivellc.com/aeopulse/api/audit?domain=...`) for the queried domain.
- **Privacy / Data Disclosure:** Sends only the queried public domain hostname on explicit user click; zero URL paths, zero cookies, zero background tracking, zero third-party analytics. Firefox `data_collection_permissions`: `browsingActivity`.
- **Upgrade Link:** `https://sites.silentdirectivellc.com/aeopulse/#pricing` ($79 one-time 50-page Agency Audit Pass, zero auto-rebill).

### Extension 2 — DMARC Quick Audit (`dmarc-quick-mv3-v1.0.0.zip`)
- **Name:** `DMARC Quick Audit — SPF, DKIM & DNS Fix`
- **Category:** Developer Tools (Edge/CWS) / Web Development (AMO)
- **Short Description:** 1-click SPF, DKIM, DMARC, MX, and DNSBL deliverability grade with copy-paste DNS fix records for the current tab domain.
- **Permissions Justification:**
  - `activeTab`: Reads the hostname of the currently active tab ONLY when the user clicks the extension icon.
  - `host_permissions` (`https://sites.silentdirectivellc.com/*`): Calls the live DMARC audit endpoint (`https://sites.silentdirectivellc.com/dmarc/api/audit?domain=...`) for the queried domain.
- **Privacy / Data Disclosure:** Sends only the queried public domain hostname on explicit user click; zero URL paths, zero cookies, zero background tracking, zero third-party analytics. Firefox `data_collection_permissions`: `browsingActivity`.
- **Upgrade Link:** `https://sites.silentdirectivellc.com/dmarc/#bulk-pack` ($29 one-time 500-domain Bulk Agency Pack, zero recurring subscription).

### Extension 3 — Shopify Stack X-Ray (`shopify-stack-xray-mv3-v1.0.0.zip`)
- **Name:** `Shopify Stack X-Ray — Theme & App Detector`
- **Category:** Shopping / Developer Tools
- **Short Description:** 100% local Shopify theme & app detector for Klaviyo, Gorgias, Yotpo, Recharge, Attentive, Postscript, Triple Whale, and Meta Pixel.
- **Permissions Justification:**
  - `activeTab`: Grants temporary read access to the active tab ONLY when the user clicks the extension icon.
  - `scripting`: Executes a single read-only DOM/script inspection function on the active tab on click to detect public storefront theme metadata and installed app scripts locally.
  - **Zero `host_permissions`**, **zero background scripts**, **zero network calls**.
- **Privacy / Data Disclosure:** 100% client-side execution. Collects and transmits ZERO data. Firefox `data_collection_permissions`: `none`.
- **Commercial / FTC Disclosure (16 CFR Part 255):** Popup includes optional links to `https://bm16-calcembed.pages.dev/` (operated by Silent Directive LLC) with explicit FTC `16 CFR Part 255` referral disclosure directly beneath the links.

## 4. Reviewer Test Instructions (Paste into Store Notes)

1. Open any public HTTPS website (e.g., `https://stripe.com` for AEOPulse & DMARC, or any Shopify storefront for Shopify Stack X-Ray).
2. Click the extension toolbar icon once.
3. Verify the popup renders cleanly with zero console errors and zero background network activity.
4. On `aeopulse-inspector-mv3` and `dmarc-quick-mv3`, test manual domain entry and copy-to-clipboard buttons; on `shopify-stack-xray-mv3`, verify offline/local detection with DevTools Network tab showing 0 outbound requests.
