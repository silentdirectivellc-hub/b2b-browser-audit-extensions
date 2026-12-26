"use strict";

const API_BASE = "https://sites.silentdirectivellc.com/dmarc/api/audit?domain=";
const BULK_PACK_URL = "https://sites.silentdirectivellc.com/dmarc/#bulk-pack";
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

function formatDnsLine(rec) {
  const host = rec.host || rec.fqdn || "@";
  const type = rec.type || "TXT";
  const ttl = rec.ttl || 3600;
  const val = rec.value || "";
  return host + "  " + ttl + "  IN  " + type + "  \"" + val + "\"";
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
  const auditBtn = document.getElementById("audit-btn");
  const statusBox = document.getElementById("status-box");
  const loadingBox = document.getElementById("loading-box");
  const loadingText = document.getElementById("loading-text");
  const resultsBox = document.getElementById("results");
  const gradeBadge = document.getElementById("grade-badge");
  const resDomain = document.getElementById("res-domain");
  const resMeta = document.getElementById("res-meta");
  const riskPill = document.getElementById("risk-pill");
  const kpiSpf = document.getElementById("kpi-spf");
  const kpiSpfSub = document.getElementById("kpi-spf-sub");
  const kpiDmarc = document.getElementById("kpi-dmarc");
  const kpiDmarcSub = document.getElementById("kpi-dmarc-sub");
  const kpiDkim = document.getElementById("kpi-dkim");
  const kpiDkimSub = document.getElementById("kpi-dkim-sub");
  const kpiTrust = document.getElementById("kpi-trust");
  const kpiTrustSub = document.getElementById("kpi-trust-sub");
  const fixesTitle = document.getElementById("fixes-title");
  const fixesList = document.getElementById("fixes-list");
  const copyAllBtn = document.getElementById("copy-all-btn");
  const quotaMeta = document.getElementById("quota-meta");

  let latestFixesText = "";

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
    auditBtn.disabled = active;
    if (active) {
      loadingText.textContent = "Querying live DNS for " + domain + " (SPF, DKIM, DMARC, MX)...";
      loadingBox.classList.remove("hidden");
    } else {
      loadingBox.classList.add("hidden");
    }
  }

  function renderAudit(data) {
    hideNotice();
    resultsBox.classList.remove("hidden");

    const score = Number(data.deliverabilityScore || 0);
    const grade = String(data.deliverabilityGrade || "-");
    gradeBadge.textContent = grade;
    gradeBadge.className = "grade-badge" + (score >= 80 ? "" : score >= 55 ? " warn" : " fail");

    resDomain.textContent = data.domain || "";
    const provider = data.mailProvider || "Unknown MX";
    resMeta.textContent = "Score " + score + "/100 | " + provider;

    const risk = String(data.coldOutreachRisk || "UNKNOWN").toUpperCase();
    riskPill.textContent = risk + " RISK";
    riskPill.className = "pill " + (risk === "LOW" ? "pass" : risk === "MEDIUM" ? "warn" : "fail");

    const spfStatus = String(data.spfStatus || "MISSING");
    kpiSpf.textContent = spfStatus;
    const lookups = typeof data.spfLookupCount === "number" ? data.spfLookupCount : 0;
    kpiSpfSub.textContent = lookups + "/10 DNS lookups" + (data.spfExceeds10Lookups ? " (OVER)" : "");

    const policy = data.dmarcPolicy ? "p=" + data.dmarcPolicy : "MISSING";
    kpiDmarc.textContent = policy;
    kpiDmarcSub.textContent = data.dmarcReportingConfigured ? "RUA reporting ON" : "No RUA reporting";

    const selectors = Array.isArray(data.dkimSelectorsFound) ? data.dkimSelectorsFound : [];
    kpiDkim.textContent = data.dkimDetected ? "DETECTED" : "NOT FOUND";
    kpiDkimSub.textContent = selectors.length ? selectors.join(", ") : "0/12 common selectors";

    kpiTrust.textContent = data.dnsblListed ? "LISTED" : "CLEAN";
    kpiTrustSub.textContent = "MTA-STS: " + (data.mtaStsEnabled ? "ON" : "OFF") + " | BIMI: " + (data.bimiEnabled ? "ON" : "OFF");

    clearElement(fixesList);
    const fixes = Array.isArray(data.dnsFixRecords) ? data.dnsFixRecords : [];
    fixesTitle.textContent = "Copy-Paste DNS Fixes (" + fixes.length + ")";

    if (fixes.length === 0) {
      copyAllBtn.classList.add("hidden");
      latestFixesText = "";
      fixesList.appendChild(createEl("div", "fix-reason", "No urgent DNS gaps detected for this domain."));
    } else {
      latestFixesText = fixes.map((r) => "; [" + (r.priority || "FIX") + "] " + (r.action || r.check || "") + "\n" + formatDnsLine(r)).join("\n\n");
      copyAllBtn.classList.remove("hidden");
      copyAllBtn.textContent = "Copy all fixes";

      for (const rec of fixes) {
        const card = createEl("div", "fix-card");
        const head = createEl("div", "fix-head");
        const left = createEl("div");
        const prio = String(rec.priority || "P2").toUpperCase();
        const prioCls = prio === "P0" || prio === "P1" ? "fail" : "warn";
        left.appendChild(createEl("span", "pill " + prioCls, prio));
        left.appendChild(createEl("span", "fix-title", " " + (rec.action || rec.check || "DNS Record")));

        const copyBtn = createEl("button", "mini-btn", "Copy");
        copyBtn.type = "button";
        const lineText = formatDnsLine(rec);
        copyBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(rec.value || lineText);
            copyBtn.textContent = "Copied!";
            setTimeout(() => {
              copyBtn.textContent = "Copy";
            }, 1500);
          } catch (_) {
            copyBtn.textContent = "Failed";
          }
        });

        head.appendChild(left);
        head.appendChild(copyBtn);
        card.appendChild(head);
        card.appendChild(createEl("code", "fix-code", lineText));
        if (rec.reason) {
          card.appendChild(createEl("div", "fix-reason", rec.reason));
        }
        fixesList.appendChild(card);
      }
    }

    if (data.rateLimit && typeof data.rateLimit.remaining === "number") {
      quotaMeta.textContent = "Free audits left today: " + data.rateLimit.remaining + "/" + (data.rateLimit.limit || 5);
    }
  }

  async function runAudit(rawDomain) {
    const domain = normalizeDomain(rawDomain);
    if (!domain) {
      resultsBox.classList.add("hidden");
      showNotice("Enter a valid public domain (for example: stripe.com) to inspect SPF, DKIM & DMARC.");
      return;
    }
    domainInput.value = domain;
    hideNotice();
    setLoading(true, domain);

    const hasPerm = await ensureHostPermission();
    if (!hasPerm) {
      setLoading(false, domain);
      showNotice("Grant permission to query sites.silentdirectivellc.com for live DNS audits.", {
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
        showNotice("Daily free audit limit reached for this IP. Audit up to 500 domains in bulk with the $29 one-time pack.", {
          linkHref: BULK_PACK_URL,
          linkText: "Open $29 500-Domain Bulk Pack"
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
      showNotice("Network error contacting DMARC API: " + (err && err.message ? err.message : "offline"), { isError: true });
    } finally {
      setLoading(false, domain);
    }
  }

  copyAllBtn.addEventListener("click", async () => {
    if (!latestFixesText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(latestFixesText);
      copyAllBtn.textContent = "Copied!";
      setTimeout(() => {
        copyAllBtn.textContent = "Copy all fixes";
      }, 1800);
    } catch (_) {
      copyAllBtn.textContent = "Copy failed";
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
      showNotice("Open any public website tab or enter a domain above to audit SPF, DKIM & DMARC.");
    }
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initPopup);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { normalizeDomain, formatDnsLine, API_BASE, BULK_PACK_URL };
}
