"use strict";

const API_BASE = "https://sites.silentdirectivellc.com/aeopulse/api/audit?domain=";
const PRICING_URL = "https://sites.silentdirectivellc.com/aeopulse/#pricing";
const HOST_ORIGIN = "https://sites.silentdirectivellc.com/*";
const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

function getExtApi() {
  if (typeof browser !== "undefined" && browser.tabs) {
    return browser;
  }
  if (typeof chrome !== "undefined" && chrome.tabs) {
    return chrome;
  }
  return null;
}

function normalizeDomain(raw) {
  if (!raw || typeof raw !== "string") {
    return "";
  }
  let candidate = raw.trim().toLowerCase();
  if (!candidate) {
    return "";
  }
  try {
    const withProto = candidate.includes("://") ? candidate : "https://" + candidate;
    const parsed = new URL(withProto);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    candidate = parsed.hostname.toLowerCase();
  } catch (_) {
    candidate = candidate.split("/")[0].split(":")[0];
  }
  if (candidate.startsWith("www.")) {
    candidate = candidate.slice(4);
  }
  if (!DOMAIN_RE.test(candidate)) {
    return "";
  }
  return candidate;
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

function ensureHostPermission() {
  const api = getExtApi();
  if (!api || !api.permissions || !api.permissions.contains) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    try {
      const maybePromise = api.permissions.contains({ origins: [HOST_ORIGIN] }, (granted) => {
        resolve(Boolean(granted));
      });
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then((granted) => resolve(Boolean(granted))).catch(() => resolve(true));
      }
    } catch (_) {
      resolve(true);
    }
  });
}

function requestHostPermission() {
  const api = getExtApi();
  if (!api || !api.permissions || !api.permissions.request) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    try {
      const maybePromise = api.permissions.request({ origins: [HOST_ORIGIN] }, (granted) => {
        resolve(Boolean(granted));
      });
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then((granted) => resolve(Boolean(granted))).catch(() => resolve(false));
      }
    } catch (_) {
      resolve(false);
    }
  });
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

function initPopup() {
  if (typeof document === "undefined") {
    return;
  }
  const form = document.getElementById("audit-form");
  const domainInput = document.getElementById("domain-input");
  const inspectBtn = document.getElementById("inspect-btn");
  const statusBox = document.getElementById("status-box");
  const loadingBox = document.getElementById("loading-box");
  const loadingText = document.getElementById("loading-text");
  const resultsBox = document.getElementById("results");
  const gradeBadge = document.getElementById("grade-badge");
  const resDomain = document.getElementById("res-domain");
  const resScoreLine = document.getElementById("res-score-line");
  const pillarsGrid = document.getElementById("pillars-grid");
  const llmsSummary = document.getElementById("llms-summary");
  const copyLlmsBtn = document.getElementById("copy-llms-btn");
  const crawlerCount = document.getElementById("crawler-count");
  const crawlerList = document.getElementById("crawler-list");
  const schemaMeta = document.getElementById("schema-meta");
  const schemaTags = document.getElementById("schema-tags");
  const findingsList = document.getElementById("findings-list");
  const quotaMeta = document.getElementById("quota-meta");

  let latestGeneratedLlms = "";

  function showNotice(message, opts) {
    const options = opts || {};
    clearElement(statusBox);
    statusBox.className = "notice" + (options.isError ? " error" : "");
    statusBox.appendChild(createEl("div", "", message));
    if (options.linkHref && options.linkText) {
      const a = createEl("a", "notice-action", options.linkText);
      a.href = options.linkHref;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      statusBox.appendChild(a);
    }
    if (options.buttonText && typeof options.onButton === "function") {
      const btn = createEl("button", "notice-action", options.buttonText);
      btn.type = "button";
      btn.addEventListener("click", options.onButton);
      statusBox.appendChild(btn);
    }
  }

  function hideNotice() {
    statusBox.className = "notice hidden";
    clearElement(statusBox);
  }

  function setLoading(active, domain) {
    inspectBtn.disabled = active;
    if (active) {
      loadingText.textContent = "Auditing " + domain + " (/llms.txt, AI crawlers, JSON-LD)...";
      loadingBox.classList.remove("hidden");
    } else {
      loadingBox.classList.add("hidden");
    }
  }

  function renderAudit(data) {
    hideNotice();
    resultsBox.classList.remove("hidden");

    const score = Number(data.aeoScore || 0);
    const grade = String(data.aeoGrade || "-");
    gradeBadge.textContent = grade;
    gradeBadge.className = "grade-badge" + (score >= 75 ? "" : score >= 50 ? " warn" : " fail");

    resDomain.textContent = data.domain || "";
    const elapsed = data.elapsedMs ? " | " + data.elapsedMs + "ms" : "";
    const cacheTag = data.cached ? " (cached)" : "";
    resScoreLine.textContent = "AEO Citation Score: " + score + "/100" + elapsed + cacheTag;

    clearElement(pillarsGrid);
    const breakdown = data.scoreBreakdown || {};
    const pillarMap = [
      ["llmsTxt", "/llms.txt"],
      ["aiCrawlers", "AI Crawlers"],
      ["structuredSchema", "JSON-LD Schema"],
      ["pageSemantics", "Page Semantics"]
    ];
    for (const [key, label] of pillarMap) {
      const item = breakdown[key] || { score: 0, max: 25 };
      const box = createEl("div", "pillar-item");
      const top = createEl("div", "pillar-top");
      top.appendChild(createEl("span", "", label));
      top.appendChild(createEl("strong", "", item.score + "/" + item.max));
      const bar = createEl("div", "pillar-bar");
      const fill = createEl("div", "pillar-fill");
      const pct = item.max > 0 ? Math.min(100, Math.round((item.score / item.max) * 100)) : 0;
      fill.style.width = pct + "%";
      bar.appendChild(fill);
      box.appendChild(top);
      box.appendChild(bar);
      pillarsGrid.appendChild(box);
    }

    clearElement(llmsSummary);
    const llms = data.llmsTxt || {};
    const llmsRow1 = createEl("div");
    const statusPill = createEl(
      "span",
      "pill " + (data.llmsTxtPresent && !llms.htmlFallbackTrap ? "pass" : "fail"),
      data.llmsTxtPresent && !llms.htmlFallbackTrap ? "LIVE" : llms.htmlFallbackTrap ? "HTML TRAP" : "MISSING"
    );
    llmsRow1.appendChild(statusPill);
    const detailsText = data.llmsTxtPresent
      ? " HTTP " + (llms.status || 200) + " | " + (llms.bytes || 0) + " bytes | " + (llms.sectionCount || 0) + " sections"
      : " No valid /llms.txt detected (HTTP " + (llms.status || 404) + ")";
    llmsRow1.appendChild(createEl("span", "", detailsText));
    llmsSummary.appendChild(llmsRow1);

    const fullRow = createEl("div");
    fullRow.appendChild(createEl("span", "pill " + (data.llmsFullPresent ? "pass" : "warn"), data.llmsFullPresent ? "llms-full.txt LIVE" : "llms-full.txt MISSING"));
    llmsSummary.appendChild(fullRow);

    latestGeneratedLlms = typeof data.generatedLlmsTxt === "string" ? data.generatedLlmsTxt : "";
    if (latestGeneratedLlms) {
      copyLlmsBtn.classList.remove("hidden");
      copyLlmsBtn.textContent = "Copy starter /llms.txt";
    } else {
      copyLlmsBtn.classList.add("hidden");
    }

    clearElement(crawlerList);
    const crawlers = (data.robotsTxt && Array.isArray(data.robotsTxt.crawlers)) ? data.robotsTxt.crawlers : [];
    const blocked = Array.isArray(data.blockedCrawlers) ? data.blockedCrawlers : [];
    crawlerCount.textContent = blocked.length === 0 ? "0 blocked" : blocked.length + " blocked";
    for (const c of crawlers) {
      const row = createEl("div", "crawler-row");
      row.appendChild(createEl("span", "crawler-name", c.crawler || "Unknown"));
      const st = String(c.status || "unknown").toLowerCase();
      const cls = st === "allowed" ? "pass" : st === "blocked" ? "fail" : "warn";
      row.appendChild(createEl("span", "pill " + cls, st));
      crawlerList.appendChild(row);
    }
    if (crawlers.length === 0) {
      crawlerList.appendChild(createEl("div", "", "No robots.txt crawler rules parsed."));
    }

    clearElement(schemaTags);
    const types = Array.isArray(data.schemaTypes) ? data.schemaTypes : [];
    schemaMeta.textContent = (data.schemaValidBlocks || 0) + " valid JSON-LD";
    if (types.length > 0) {
      for (const t of types.slice(0, 8)) {
        schemaTags.appendChild(createEl("span", "schema-tag", t));
      }
    } else {
      schemaTags.appendChild(createEl("span", "pill fail", "No JSON-LD schema found"));
    }

    clearElement(findingsList);
    const findings = Array.isArray(data.findings) ? data.findings : [];
    for (const f of findings.slice(0, 4)) {
      const li = createEl("li");
      li.appendChild(createEl("strong", "", (f.title || f.category || "Finding") + ": "));
      li.appendChild(createEl("span", "", f.detail || ""));
      findingsList.appendChild(li);
    }

    if (data.rateLimit && typeof data.rateLimit.remaining === "number") {
      quotaMeta.textContent = "Free audits left today: " + data.rateLimit.remaining + "/" + (data.rateLimit.limit || 3);
    }
  }

  async function runAudit(rawDomain) {
    const domain = normalizeDomain(rawDomain);
    if (!domain) {
      resultsBox.classList.add("hidden");
      showNotice("Enter a valid public domain (for example: stripe.com) to run an AI citation audit.");
      return;
    }
    domainInput.value = domain;
    hideNotice();
    setLoading(true, domain);

    const hasPerm = await ensureHostPermission();
    if (!hasPerm) {
      setLoading(false, domain);
      showNotice("Grant permission to query sites.silentdirectivellc.com for live AEO audits.", {
        buttonText: "Allow API access",
        onButton: async () => {
          const ok = await requestHostPermission();
          if (ok) {
            runAudit(domain);
          }
        }
      });
      return;
    }

    try {
      const resp = await fetch(API_BASE + encodeURIComponent(domain), {
        method: "GET",
        headers: { "Accept": "application/json" }
      });
      let payload = null;
      try {
        payload = await resp.json();
      } catch (_) {
        payload = null;
      }

      if (resp.status === 429) {
        resultsBox.classList.add("hidden");
        showNotice("Daily free audit limit reached for this IP. Unlock 50-page agency crawls with the one-time $79 pass.", {
          linkHref: PRICING_URL,
          linkText: "Open $79 Agency Audit Pass"
        });
        return;
      }
      if (!resp.ok || !payload || !payload.ok) {
        resultsBox.classList.add("hidden");
        const msg = (payload && (payload.error || payload.message)) || ("Audit API returned HTTP " + resp.status);
        showNotice("Could not audit " + domain + ": " + msg, { isError: true });
        return;
      }
      renderAudit(payload);
    } catch (err) {
      resultsBox.classList.add("hidden");
      showNotice("Network error contacting AEOPulse API: " + (err && err.message ? err.message : "offline"), { isError: true });
    } finally {
      setLoading(false, domain);
    }
  }

  copyLlmsBtn.addEventListener("click", async () => {
    if (!latestGeneratedLlms) {
      return;
    }
    try {
      await navigator.clipboard.writeText(latestGeneratedLlms);
      copyLlmsBtn.textContent = "Copied!";
      setTimeout(() => {
        copyLlmsBtn.textContent = "Copy starter /llms.txt";
      }, 1800);
    } catch (_) {
      copyLlmsBtn.textContent = "Copy failed";
    }
  });

  form.addEventListener("submit", (evt) => {
    evt.preventDefault();
    runAudit(domainInput.value);
  });

  queryActiveTab().then((tab) => {
    const activeDomain = tab && tab.url ? normalizeDomain(tab.url) : "";
    if (activeDomain) {
      domainInput.value = activeDomain;
      runAudit(activeDomain);
    } else {
      showNotice("Open any public website tab or type a domain above to inspect AI citation readiness.");
    }
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initPopup);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { normalizeDomain, API_BASE, PRICING_URL };
}
