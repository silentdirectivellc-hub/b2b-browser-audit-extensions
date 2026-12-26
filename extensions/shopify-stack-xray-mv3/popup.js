"use strict";

const CALCEMBED_URL = "https://bm16-calcembed.pages.dev/";

function getExtApi() {
  if (typeof browser !== "undefined" && browser.tabs) {
    return browser;
  }
  if (typeof chrome !== "undefined" && chrome.tabs) {
    return chrome;
  }
  return null;
}

/**
 * Self-contained active-tab DOM & script X-Ray function.
 * Executed on demand via chrome.scripting.executeScript (zero network calls).
 */
function inspectPageStack() {
  const win = typeof window !== "undefined" ? window : {};
  const doc = typeof document !== "undefined" ? document : null;
  if (!doc) {
    return { error: "No document available" };
  }

  const scripts = Array.from(doc.querySelectorAll("script"));
  const scriptSrcs = scripts
    .map((s) => (s.getAttribute("src") || "").trim())
    .filter(Boolean);
  const inlineText = scripts
    .filter((s) => !s.getAttribute("src"))
    .map((s) => s.textContent || "")
    .join("\n")
    .slice(0, 350000);
  const linkHrefs = Array.from(doc.querySelectorAll("link[href]"))
    .map((l) => (l.getAttribute("href") || "").trim())
    .filter(Boolean);
  const iframeSrcs = Array.from(doc.querySelectorAll("iframe[src]"))
    .map((f) => (f.getAttribute("src") || "").trim())
    .filter(Boolean);

  const allUrls = scriptSrcs.concat(linkHrefs, iframeSrcs);
  const allUrlsLower = allUrls.map((u) => u.toLowerCase());
  const inlineLower = inlineText.toLowerCase();

  function findUrlMatch(patterns) {
    for (let i = 0; i < allUrlsLower.length; i += 1) {
      const u = allUrlsLower[i];
      for (let j = 0; j < patterns.length; j += 1) {
        if (u.includes(patterns[j])) {
          return patterns[j];
        }
      }
    }
    return "";
  }

  function hasInline(patterns) {
    for (let i = 0; i < patterns.length; i += 1) {
      if (inlineLower.includes(patterns[i])) {
        return patterns[i];
      }
    }
    return "";
  }

  function hasSelector(selectors) {
    for (let i = 0; i < selectors.length; i += 1) {
      try {
        if (doc.querySelector(selectors[i])) {
          return selectors[i];
        }
      } catch (_) {
        // Ignore invalid selector edge cases
      }
    }
    return "";
  }

  // 1. Shopify Storefront & Theme Detection
  const shopifyGlobal = win.Shopify && typeof win.Shopify === "object" ? win.Shopify : null;
  const shopifyUrlCue = findUrlMatch(["cdn.shopify.com", "cdn.shopifycdn.net", "monorail-edge.shopifysvc.com"]);
  const shopifyDomCue = hasSelector([
    "[id^='shopify-section-']",
    "meta[name='shopify-checkout-api-token']",
    "meta[name='shopify-digital-wallet']"
  ]);
  const shopifyInlineCue = hasInline(["shopify.theme", "shopifyanalytics", "window.shopify"]);

  let themeName = "";
  let themeId = "";
  let themeStoreId = "";
  let themeRole = "";
  let shopDomain = "";
  let currency = "";

  if (shopifyGlobal) {
    if (shopifyGlobal.theme && typeof shopifyGlobal.theme === "object") {
      themeName = shopifyGlobal.theme.name ? String(shopifyGlobal.theme.name) : "";
      themeId = shopifyGlobal.theme.id ? String(shopifyGlobal.theme.id) : "";
      themeStoreId = shopifyGlobal.theme.theme_store_id ? String(shopifyGlobal.theme.theme_store_id) : "";
      themeRole = shopifyGlobal.theme.role ? String(shopifyGlobal.theme.role) : "";
    }
    shopDomain = shopifyGlobal.shop ? String(shopifyGlobal.shop) : "";
    if (shopifyGlobal.currency && shopifyGlobal.currency.active) {
      currency = String(shopifyGlobal.currency.active);
    }
  }

  // Fallback regex extraction from inline script if executed in ISOLATED world
  if (!themeName) {
    const m = inlineText.match(/Shopify\.theme\s*=\s*\{[^}]{0,600}?"name"\s*:\s*"([^"]+)"/);
    if (m && m[1]) {
      themeName = m[1];
    }
  }
  if (!themeId) {
    const m = inlineText.match(/Shopify\.theme\s*=\s*\{[^}]{0,600}?"id"\s*:\s*(\d+)/);
    if (m && m[1]) {
      themeId = m[1];
    }
  }
  if (!themeStoreId) {
    const m = inlineText.match(/Shopify\.theme\s*=\s*\{[^}]{0,600}?"theme_store_id"\s*:\s*(\d+)/);
    if (m && m[1]) {
      themeStoreId = m[1];
    }
  }
  if (!shopDomain) {
    const m = inlineText.match(/Shopify\.shop\s*=\s*["']([^"']+\.myshopify\.com)["']/i);
    if (m && m[1]) {
      shopDomain = m[1];
    }
  }

  const isShopify = Boolean(shopifyGlobal || shopifyUrlCue || shopifyDomCue || shopifyInlineCue || themeName);
  const os2Sections = doc.querySelectorAll("[id^='shopify-section-']").length;

  // 2. Marketing, Retention, CX & Attribution Stack Detectors
  const checks = [
    {
      id: "klaviyo",
      name: "Klaviyo",
      category: "Email & SMS",
      globals: () => Boolean(win.klaviyo || win._learnq || win.__klKey),
      urls: ["static.klaviyo.com", "a.klaviyo.com", "klaviyo.com/onsite"],
      inline: ["static.klaviyo.com", "_learnq", "klaviyo.push"],
      selectors: [".klaviyo-form", "form[action*='klaviyo']"]
    },
    {
      id: "gorgias",
      name: "Gorgias",
      category: "Helpdesk & CX",
      globals: () => Boolean(win.GorgiasChat || win.gorgiasChat || win.GORGIAS_CHAT_APP_ID),
      urls: ["config.gorgias.chat", "bundle.gorgias.chat", "gorgias.chat", "gorgias.io"],
      inline: ["gorgiaschat", "config.gorgias.chat"],
      selectors: ["#gorgias-chat-container", "iframe[id*='gorgias']"]
    },
    {
      id: "yotpo",
      name: "Yotpo",
      category: "Reviews & Loyalty",
      globals: () => Boolean(win.yotpo || win.Yotpo || win.yotpoWidgetsContainer),
      urls: ["staticw2.yotpo.com", "cdn-widgetsrepository.yotpo.com", "yotpo.com"],
      inline: ["staticw2.yotpo.com", "yotpowidgets"],
      selectors: [".yotpo-main-widget", ".yotpo-widget-instance", "[data-yotpo-product-id]"]
    },
    {
      id: "recharge",
      name: "Recharge",
      category: "Subscriptions",
      globals: () => Boolean(win.ReCharge || win.Recharge || win.rcWidget),
      urls: ["static.rechargecdn.com", "cdn.rechargeapps.com", "rechargepayments.com", "rechargeapps.com"],
      inline: ["rechargecdn.com", "rechargepayments.com", "rc_widget"],
      selectors: [".rc-widget", "[data-rc-widget]", "a[href*='/tools/recurring']"]
    },
    {
      id: "attentive",
      name: "Attentive",
      category: "SMS Marketing",
      globals: () => Boolean(win.__attentive || win.attentive || win.__attentive_domain),
      urls: ["cdn.attn.tv", "attn.tv", "attentivemobile.com"],
      inline: ["cdn.attn.tv", "__attentive"],
      selectors: ["#attentive_overlay", "iframe[id*='attentive']"]
    },
    {
      id: "postscript",
      name: "Postscript",
      category: "SMS Marketing",
      globals: () => Boolean(win.postscript || win.Postscript),
      urls: ["sdk.postscript.io", "postscript.io"],
      inline: ["sdk.postscript.io", "window.postscript"],
      selectors: ["[id*='postscript']", "iframe[src*='postscript.io']"]
    },
    {
      id: "triple_whale",
      name: "Triple Whale",
      category: "Attribution",
      globals: () => Boolean(win.TriplePixel || win.TriplePixelData),
      urls: ["api.triplewhale.com", "triplewhale.com"],
      inline: ["triplepixel", "api.triplewhale.com"],
      selectors: []
    }
  ];

  const apps = checks.map((item) => {
    const evidence = [];
    if (item.globals()) {
      evidence.push("global");
    }
    const urlHit = findUrlMatch(item.urls);
    if (urlHit) {
      evidence.push("script:" + urlHit);
    }
    const inlineHit = hasInline(item.inline);
    if (inlineHit && !urlHit) {
      evidence.push("inline:" + inlineHit);
    }
    const domHit = hasSelector(item.selectors);
    if (domHit) {
      evidence.push("dom:" + domHit);
    }
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      detected: evidence.length > 0,
      evidence: evidence.join(", ")
    };
  });

  // 3. Meta Pixel & CAPI Readiness Signals (Zero cookie value reads — boolean presence only)
  const metaEvidence = [];
  const pixelIds = [];
  const fbqRegex = /fbq\s*\(\s*['"]init['"]\s*,\s*['"](\d{8,20})['"]/g;
  let match = fbqRegex.exec(inlineText);
  while (match) {
    if (!pixelIds.includes(match[1])) {
      pixelIds.push(match[1]);
    }
    match = fbqRegex.exec(inlineText);
  }
  if (win.fbq || win._fbq) {
    metaEvidence.push("global:fbq");
  }
  const fbScript = findUrlMatch(["connect.facebook.net", "fbevents.js"]);
  if (fbScript) {
    metaEvidence.push("script:" + fbScript);
  }
  if (pixelIds.length > 0) {
    metaEvidence.push("pixel:" + pixelIds.slice(0, 2).join(","));
  }
  const hasEventIdCue = /eventid|event_id/i.test(inlineText) && (metaEvidence.length > 0 || inlineLower.includes("fbq"));
  const hasCapiServerCue = Boolean(
    findUrlMatch(["getelevar.com", "stape.io", "blotout.io", "sgtm"]) ||
    hasInline(["facebook_capi", "conversions api", "eventid"])
  );
  let hasFbpCookieFlag = false;
  try {
    const rawCookie = typeof doc.cookie === "string" ? doc.cookie : "";
    hasFbpCookieFlag = /(?:^|;\s*)_fbp=/.test(rawCookie);
  } catch (_) {
    hasFbpCookieFlag = false;
  }
  if (hasEventIdCue || hasCapiServerCue) {
    metaEvidence.push("CAPI dedup cue");
  } else if (metaEvidence.length > 0) {
    metaEvidence.push(hasFbpCookieFlag ? "_fbp active, no inline CAPI cue" : "browser pixel only");
  }

  apps.push({
    id: "meta_pixel_capi",
    name: "Meta Pixel / CAPI",
    category: "Paid Social",
    detected: metaEvidence.length > 0,
    evidence: metaEvidence.join(", "),
    capiCue: Boolean(hasEventIdCue || hasCapiServerCue),
    pixelIds: pixelIds.slice(0, 3)
  });

  return {
    host: (win.location && win.location.hostname) ? String(win.location.hostname) : "",
    url: (win.location && win.location.href) ? String(win.location.href) : "",
    isShopify: isShopify,
    theme: {
      name: themeName,
      id: themeId,
      themeStoreId: themeStoreId,
      role: themeRole,
      shopDomain: shopDomain,
      currency: currency,
      os2Sections: os2Sections
    },
    apps: apps
  };
}

function queryActiveTab() {
  const api = getExtApi();
  if (!api || !api.tabs) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const maybePromise = api.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (api.runtime && api.runtime.lastError) {
          resolve(null);
          return;
        }
        resolve(Array.isArray(tabs) && tabs.length ? tabs[0] : null);
      });
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then((tabs) => resolve(Array.isArray(tabs) && tabs.length ? tabs[0] : null)).catch(() => resolve(null));
      }
    } catch (_) {
      resolve(null);
    }
  });
}

async function runActiveTabXray(tabId) {
  const api = getExtApi();
  if (!api || !api.scripting || !api.scripting.executeScript) {
    throw new Error("Scripting API unavailable in this browser context.");
  }

  async function execWith(opts) {
    return new Promise((resolve, reject) => {
      try {
        const maybePromise = api.scripting.executeScript(opts, (results) => {
          if (api.runtime && api.runtime.lastError) {
            reject(new Error(api.runtime.lastError.message));
            return;
          }
          resolve(results);
        });
        if (maybePromise && typeof maybePromise.then === "function") {
          maybePromise.then(resolve).catch(reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  let results;
  try {
    results = await execWith({
      target: { tabId: tabId },
      world: "MAIN",
      func: inspectPageStack
    });
  } catch (_) {
    // Graceful fallback for older Firefox versions without MAIN world support
    results = await execWith({
      target: { tabId: tabId },
      func: inspectPageStack
    });
  }

  if (!Array.isArray(results) || !results.length || !results[0].result) {
    throw new Error("Unable to inspect active page DOM.");
  }
  return results[0].result;
}

function clearElement(el) {
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

function createEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined && text !== null) {
    node.textContent = String(text);
  }
  return node;
}

function buildTextSummary(data) {
  const lines = [];
  lines.push("Shopify Stack X-Ray: " + (data.host || "unknown"));
  lines.push("Storefront: " + (data.isShopify ? "Shopify Detected" : "Non-Shopify / Unknown"));
  if (data.theme && data.theme.name) {
    lines.push("Theme: " + data.theme.name + (data.theme.id ? " (ID " + data.theme.id + ")" : ""));
  }
  if (data.theme && data.theme.shopDomain) {
    lines.push("Shop Domain: " + data.theme.shopDomain);
  }
  const detected = (data.apps || []).filter((a) => a.detected);
  const missing = (data.apps || []).filter((a) => !a.detected);
  lines.push("Detected (" + detected.length + "): " + (detected.length ? detected.map((a) => a.name + " [" + a.evidence + "]").join("; ") : "None"));
  lines.push("Not Detected (" + missing.length + "): " + (missing.length ? missing.map((a) => a.name).join(", ") : "None"));
  return lines.join("\n");
}

function initPopup() {
  if (typeof document === "undefined") {
    return;
  }
  const rescanBtn = document.getElementById("rescan-btn");
  const statusBox = document.getElementById("status-box");
  const resultsBox = document.getElementById("results");
  const storeHost = document.getElementById("store-host");
  const storeSub = document.getElementById("store-sub");
  const shopifyPill = document.getElementById("shopify-pill");
  const themeGrid = document.getElementById("theme-grid");
  const appsTitle = document.getElementById("apps-title");
  const appsList = document.getElementById("apps-list");
  const copyReportBtn = document.getElementById("copy-report-btn");

  let latestReport = "";

  function showNotice(msg, isError) {
    statusBox.textContent = msg;
    statusBox.className = "notice" + (isError ? " error" : "");
  }

  function hideNotice() {
    statusBox.className = "notice hidden";
    statusBox.textContent = "";
  }

  function renderScan(data) {
    hideNotice();
    resultsBox.classList.remove("hidden");

    storeHost.textContent = data.host || "Current tab";
    const t = data.theme || {};
    storeSub.textContent = t.shopDomain
      ? t.shopDomain + (t.currency ? " | " + t.currency : "")
      : (data.isShopify ? "Shopify storefront signatures detected" : "No Shopify storefront signature on this tab");

    shopifyPill.textContent = data.isShopify ? "SHOPIFY" : "NON-SHOPIFY";
    shopifyPill.className = "pill " + (data.isShopify ? "pass" : "muted");

    clearElement(themeGrid);
    const tiles = [
      ["Theme Name", t.name || (data.isShopify ? "Custom / Masked" : "N/A")],
      ["Theme ID", t.id || "-"],
      ["Architecture", t.os2Sections > 0 ? "OS 2.0 (" + t.os2Sections + " sections)" : (data.isShopify ? "Legacy / Headless" : "-")],
      ["Currency", t.currency || "-"]
    ];
    for (const [label, val] of tiles) {
      const tile = createEl("div", "theme-tile");
      tile.appendChild(createEl("div", "theme-label", label));
      tile.appendChild(createEl("div", "theme-val", val));
      themeGrid.appendChild(tile);
    }

    const apps = Array.isArray(data.apps) ? data.apps : [];
    const detectedCount = apps.filter((a) => a.detected).length;
    appsTitle.textContent = "Marketing & CX Stack (" + detectedCount + "/" + apps.length + " detected)";

    clearElement(appsList);
    const sorted = apps.slice().sort((a, b) => Number(b.detected) - Number(a.detected));
    for (const app of sorted) {
      const row = createEl("div", "app-row" + (app.detected ? " detected" : ""));
      const left = createEl("div");
      const titleLine = createEl("div");
      titleLine.appendChild(createEl("span", "app-name", app.name));
      titleLine.appendChild(createEl("span", "app-cat", "  " + app.category));
      left.appendChild(titleLine);
      left.appendChild(createEl("div", "app-evidence", app.detected ? app.evidence : "Not detected in active DOM/scripts"));

      const pill = createEl(
        "span",
        "pill " + (app.detected ? "pass" : "muted"),
        app.detected ? "DETECTED" : "NONE"
      );
      row.appendChild(left);
      row.appendChild(pill);
      appsList.appendChild(row);
    }

    latestReport = buildTextSummary(data);
  }

  async function scanCurrentTab() {
    hideNotice();
    const tab = await queryActiveTab();
    if (!tab || !tab.id || !tab.url || (!tab.url.startsWith("http://") && !tab.url.startsWith("https://"))) {
      resultsBox.classList.add("hidden");
      showNotice("Open any public http(s) storefront tab, then click Shopify Stack X-Ray to scan its DOM locally.");
      return;
    }
    try {
      const data = await runActiveTabXray(tab.id);
      if (data.error) {
        resultsBox.classList.add("hidden");
        showNotice(data.error, true);
        return;
      }
      renderScan(data);
    } catch (err) {
      resultsBox.classList.add("hidden");
      showNotice("Could not scan this tab: " + (err && err.message ? err.message : "restricted page"), true);
    }
  }

  rescanBtn.addEventListener("click", scanCurrentTab);
  copyReportBtn.addEventListener("click", async () => {
    if (!latestReport) {
      return;
    }
    try {
      await navigator.clipboard.writeText(latestReport);
      copyReportBtn.textContent = "Copied!";
      setTimeout(() => {
        copyReportBtn.textContent = "Copy summary";
      }, 1500);
    } catch (_) {
      copyReportBtn.textContent = "Copy failed";
    }
  });

  scanCurrentTab();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initPopup);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { inspectPageStack, buildTextSummary, CALCEMBED_URL };
}
