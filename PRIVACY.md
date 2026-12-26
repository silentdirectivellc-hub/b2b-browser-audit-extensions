# Privacy Policy — B2B Browser Audit Extensions (Silent Directive LLC)

**Effective Date:** December 26, 2026  
**Publisher:** Silent Directive LLC (`https://silentdirectivellc.com`)

We build least-privilege, zero-tracker Manifest V3 browser extensions. None of these extensions collect browsing history in the background, inject persistent content scripts, read cookies/credentials, or include third-party analytics SDKs.

## 1. `shopify-stack-xray-mv3` (100% Client-Side)
- **Data Collected:** None.
- **Network Requests:** Zero outbound network requests.
- **Permissions:** `activeTab` and `scripting` only — runs a single read-only DOM/script check locally on the active tab when you click the toolbar icon.
- **Mozilla Firefox `data_collection_permissions`:** `["none"]`.

## 2. `aeopulse-inspector-mv3` (On-Demand Domain Audit)
- **Data Transmitted:** Only when you click the extension icon or submit a domain in the popup, the public hostname (e.g., `example.com`) is sent to `https://sites.silentdirectivellc.com/aeopulse/api/audit?domain=...` to fetch the live `/llms.txt`, AI crawler, and JSON-LD audit report.
- **Not Collected:** No URL paths, query strings, page content, cookies, form inputs, or background browsing history.
- **Permissions:** `activeTab` + narrow host permission `https://sites.silentdirectivellc.com/*` only.
- **Mozilla Firefox `data_collection_permissions`:** `["browsingActivity"]` (strictly limited to the active tab hostname on click).

## 3. `dmarc-quick-mv3` (On-Demand DNS Audit)
- **Data Transmitted:** Only when you click the extension icon or submit a domain in the popup, the public hostname (e.g., `example.com`) is sent to `https://sites.silentdirectivellc.com/dmarc/api/audit?domain=...` to query live SPF, DKIM, DMARC, MX, and DNSBL records.
- **Not Collected:** No URL paths, query strings, page content, cookies, email messages, or background browsing history.
- **Permissions:** `activeTab` + narrow host permission `https://sites.silentdirectivellc.com/*` only.
- **Mozilla Firefox `data_collection_permissions`:** `["browsingActivity"]` (strictly limited to the active tab hostname on click).

## 4. FTC Commercial Disclosure (16 CFR Part 255)
Some extensions include clearly labeled links to optional paid B2B audit tools or interactive ROI calculators operated by Silent Directive LLC (`sites.silentdirectivellc.com`, `bm16-calcembed.pages.dev`). Partner referrals featured on `bm16-calcembed.pages.dev` may earn Silent Directive LLC a commission at no extra cost to you.

## 5. Contact
For privacy or security inquiries, open an issue in this repository or visit `https://silentdirectivellc.com`.
