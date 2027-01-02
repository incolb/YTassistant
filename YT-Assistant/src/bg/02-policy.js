// YT Assistant Backend Kernel — 02-policy.js
// Browser-wide Security, Origin Classification, Domain Policy Rules, Runtime Permission Inspector, and Rate Limiter.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { ERR, KernelError, kernel, storage, detectRuntime, isLocalUrl } = BG;

  const RESTRICTED_PROTOCOLS = new Set([
    "chrome:",
    "chrome-extension:",
    "chrome-search:",
    "chrome-untrusted:",
    "devtools:",
    "edge:",
    "extension:",
    "moz-extension:",
    "opera:",
    "brave:",
    "vivaldi:",
    "about:",
    "view-source:",
    "data:",
    "blob:",
    "javascript:",
  ]);

  const RESTRICTED_HOSTS = new Set([
    "chrome.google.com",
    "chromewebstore.google.com",
    "microsoftedge.microsoft.com",
    "addons.mozilla.org",
  ]);

  // Sensitive auth/banking/vault origins protected from automated mutations by default
  const SENSITIVE_HOST_PATTERNS = [
    /^accounts\.google\.com$/i,
    /^login\.microsoftonline\.com$/i,
    /^login\.live\.com$/i,
    /^appleid\.apple\.com$/i,
    /^id\.apple\.com$/i,
    /(^|\.)(1password|bitwarden|lastpass|dashlane|keepersecurity)\./i,
    /(^|\.)proton\.me$/i,
    /(^|\.)(paypal|stripe|wise|revolut|chase|bankofamerica|wellsfargo|citibank|hsbc|sberbank|tbank|tinkoff|click\.uz|payme\.uz|uzum\.bank)\b/i,
    /^(vault|auth|sso|oauth|signin|checkout|billing|pay|onlinebank)\./i,
  ];

  // Capability matrix: what browser permissions & sender trust each capability requires
  const CAPABILITIES = Object.freeze({
    "core:read": { permissions: [], trust: "any" },
    "core:write": { permissions: [], trust: "extension" },
    "ai:invoke": { permissions: [], trust: "any" },
    "site:read": { permissions: [], trust: "any" },
    "tab:observe": { permissions: [], optionalPermissions: ["tabs"], trust: "extension" },
    "tab:control": { permissions: ["tabs"], trust: "extension" },
    "page:script": { permissions: ["scripting"], requiresHost: true, trust: "extension" },
    "system:update": { permissions: [], trust: "any" },
  });

  const DEFAULT_POLICY = Object.freeze({
    schemaVersion: 1,
    globalMode: "standard", // standard | strict | permissive
    protectSensitiveSites: true,
    rules: {}, // { [hostOrWildcard]: { access: "allow"|"readonly"|"deny", note?: string, updatedAt: number } }
  });

  function classifyUrl(rawUrl) {
    const str = String(rawUrl || "").trim();
    if (!str) {
      return { valid: false, url: "", origin: "", host: "", protocol: "", category: "restricted", sensitive: false };
    }
    try {
      const u = new URL(str);
      const protocol = u.protocol.toLowerCase();
      const host = u.hostname.toLowerCase();
      if (RESTRICTED_PROTOCOLS.has(protocol)) {
        return { valid: true, url: u.href, origin: u.origin, host, protocol, category: "restricted", sensitive: true };
      }
      if (protocol === "file:") {
        return { valid: true, url: u.href, origin: "file://", host: "", protocol, category: "restricted", sensitive: true };
      }
      if (protocol !== "http:" && protocol !== "https:") {
        return { valid: true, url: u.href, origin: u.origin, host, protocol, category: "restricted", sensitive: true };
      }
      if (RESTRICTED_HOSTS.has(host)) {
        return { valid: true, url: u.href, origin: u.origin, host, protocol, category: "restricted", sensitive: true };
      }
      const local = isLocalUrl(u.href);
      const sensitive = !local && SENSITIVE_HOST_PATTERNS.some((re) => re.test(host));
      return {
        valid: true,
        url: u.href,
        origin: u.origin,
        host,
        protocol,
        category: local ? "local" : "web",
        sensitive,
      };
    } catch (_) {
      return { valid: false, url: str, origin: "", host: "", protocol: "", category: "restricted", sensitive: false };
    }
  }

  function normalizeHostPattern(raw) {
    const s = String(raw || "").trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].split(":")[0];
    if (!s || s.length > 253 || !/^(\*\.)?[a-z0-9.-]+$/.test(s)) return "";
    return s;
  }

  function matchRule(host, rules) {
    if (!host || !rules || typeof rules !== "object") return null;
    const h = host.toLowerCase();
    if (rules[h]) return { pattern: h, ...rules[h] };
    // Check wildcard rules (*.example.com) from most specific to least specific
    const parts = h.split(".");
    for (let i = 0; i < parts.length - 1; i++) {
      const wild = "*." + parts.slice(i).join(".");
      if (rules[wild]) return { pattern: wild, ...rules[wild] };
      const bare = parts.slice(i).join(".");
      if (i > 0 && rules[bare]) return { pattern: bare, ...rules[bare] };
    }
    return null;
  }

  function createPolicyEngine() {
    let cachedPolicy = { ...DEFAULT_POLICY, rules: {} };
    const rateBuckets = new Map(); // key -> { tokens, lastRefill }

    async function loadPolicy() {
      const saved = await storage.getOne("corePolicy", null, "local");
      if (saved && typeof saved === "object") {
        cachedPolicy = {
          schemaVersion: 1,
          globalMode: ["standard", "strict", "permissive"].includes(saved.globalMode)
            ? saved.globalMode
            : "standard",
          protectSensitiveSites: saved.protectSensitiveSites !== false,
          rules: saved.rules && typeof saved.rules === "object" && !Array.isArray(saved.rules) ? { ...saved.rules } : {},
        };
      }
      return cachedPolicy;
    }

    function getPolicy() {
      return {
        ...cachedPolicy,
        rules: { ...cachedPolicy.rules },
      };
    }

    async function setGlobalMode(mode) {
      if (!["standard", "strict", "permissive"].includes(mode)) {
        throw new KernelError(ERR.VALIDATION, "Noto'g'ri policy rejimi (standard | strict | permissive).");
      }
      const next = await storage.transaction(
        "corePolicy",
        (cur) => ({
          ...(cur || DEFAULT_POLICY),
          globalMode: mode,
        }),
        { defaultValue: DEFAULT_POLICY }
      );
      cachedPolicy = next;
      kernel.bus.emit("policy.changed", { globalMode: mode });
      return getPolicy();
    }

    async function setProtectSensitiveSites(enabled) {
      const flag = !!enabled;
      const next = await storage.transaction(
        "corePolicy",
        (cur) => ({
          ...(cur || DEFAULT_POLICY),
          protectSensitiveSites: flag,
        }),
        { defaultValue: DEFAULT_POLICY }
      );
      cachedPolicy = next;
      kernel.bus.emit("policy.changed", { protectSensitiveSites: flag });
      return getPolicy();
    }

    async function setDomainRule(rawHost, access, note = "") {
      const pattern = normalizeHostPattern(rawHost);
      if (!pattern) throw new KernelError(ERR.VALIDATION, "Noto'g'ri domen nomi.");
      if (access !== null && !["allow", "readonly", "deny"].includes(access)) {
        throw new KernelError(ERR.VALIDATION, "Noto'g'ri ruxsat turi (allow | readonly | deny | null).");
      }
      const next = await storage.transaction(
        "corePolicy",
        (cur) => {
          const base = cur && typeof cur === "object" ? cur : { ...DEFAULT_POLICY };
          const rules = { ...(base.rules || {}) };
          if (access === null) {
            delete rules[pattern];
          } else {
            rules[pattern] = {
              access,
              note: String(note || "").slice(0, 140),
              updatedAt: Date.now(),
            };
          }
          return { ...base, rules };
        },
        { defaultValue: DEFAULT_POLICY }
      );
      cachedPolicy = next;
      kernel.bus.emit("policy.changed", { pattern, access });
      return getPolicy();
    }

    // Evaluates whether a given capability is allowed on a target URL
    function evaluateUrl(rawUrl, capability = "site:read") {
      const info = classifyUrl(rawUrl);
      const isMutation = capability === "page:script" || capability === "tab:control";

      // Hard invariant: browser-internal & store URLs can NEVER be scripted/injected
      if (info.category === "restricted") {
        if (capability === "tab:observe" || capability === "core:read") {
          return { allowed: true, reason: "metadata-only", access: "readonly", info };
        }
        return { allowed: false, reason: "restricted_origin", access: "deny", info };
      }

      const rule = matchRule(info.host, cachedPolicy.rules);
      if (rule) {
        if (rule.access === "deny") {
          return { allowed: false, reason: `rule_deny:${rule.pattern}`, access: "deny", info };
        }
        if (rule.access === "readonly" && isMutation) {
          return { allowed: false, reason: `rule_readonly:${rule.pattern}`, access: "readonly", info };
        }
        return { allowed: true, reason: `rule_${rule.access}:${rule.pattern}`, access: rule.access, info };
      }

      // Sensitive auth/banking/vault protection (default on unless explicit allow rule exists)
      if (cachedPolicy.protectSensitiveSites && info.sensitive && isMutation) {
        return { allowed: false, reason: "sensitive_site_protected", access: "readonly", info };
      }

      // Strict mode requires explicit allow rule for cross-site page mutations
      if (cachedPolicy.globalMode === "strict" && isMutation) {
        return { allowed: false, reason: "strict_mode_requires_allow_rule", access: "readonly", info };
      }

      return { allowed: true, reason: "default_allow", access: "allow", info };
    }

    // ---- Chrome Runtime Permission Inspector ----
    async function getPermissions() {
      const runtime = detectRuntime();
      if (runtime !== "extension" || !chrome.permissions || typeof chrome.permissions.getAll !== "function") {
        return {
          runtime,
          permissions: ["storage"],
          origins: ["https://www.youtube.com/*", "https://m.youtube.com/*"],
          capabilities: {
            tabs: false,
            scripting: false,
            alarms: false,
            webNavigation: false,
            contextMenus: false,
            allHttps: false,
          },
        };
      }
      try {
        const all = await chrome.permissions.getAll();
        const perms = Array.isArray(all.permissions) ? all.permissions : [];
        const origins = Array.isArray(all.origins) ? all.origins : [];
        const pset = new Set(perms);
        const allHttps = origins.some((o) => o === "https://*/*" || o === "<all_urls>" || o === "*://*/*");
        return {
          runtime,
          permissions: perms,
          origins,
          capabilities: {
            tabs: pset.has("tabs"),
            scripting: pset.has("scripting"),
            alarms: pset.has("alarms"),
            webNavigation: pset.has("webNavigation"),
            contextMenus: pset.has("contextMenus"),
            allHttps,
          },
        };
      } catch (e) {
        kernel.logger.warn("policy", "Failed to inspect chrome.permissions", e);
        return { runtime, permissions: [], origins: [], capabilities: {} };
      }
    }

    async function hasPermissions(permissions = [], origins = []) {
      if (!permissions.length && !origins.length) return { ok: true, missingPermissions: [], missingOrigins: [] };
      const snap = await getPermissions();
      const pset = new Set(snap.permissions);
      const missingPermissions = permissions.filter((p) => !pset.has(p));
      let missingOrigins = [];
      if (origins.length) {
        if (snap.runtime === "extension" && chrome.permissions && typeof chrome.permissions.contains === "function") {
          for (const orig of origins) {
            try {
              const ok = await chrome.permissions.contains({ origins: [orig] });
              if (!ok) missingOrigins.push(orig);
            } catch (_) {
              missingOrigins.push(orig);
            }
          }
        } else {
          missingOrigins = origins.filter((o) => !snap.origins.includes(o));
        }
      }
      return {
        ok: !missingPermissions.length && !missingOrigins.length,
        missingPermissions,
        missingOrigins,
      };
    }

    // ---- Sender Trust Classification ----
    function classifySender(sender) {
      if (!sender) return { trust: "internal", tabId: null, url: "", origin: "" };
      const runtime = detectRuntime();
      if (runtime === "userscript") {
        // In userscript sandbox, in-process calls share the sandboxed chromeShim
        const tabId = sender.tab && typeof sender.tab.id === "number" ? sender.tab.id : 0;
        const url = (sender.tab && sender.tab.url) || sender.url || "";
        return { trust: sender._trusted ? "extension" : "content", tabId, url, origin: classifyUrl(url).origin };
      }
      const extId = chrome.runtime && chrome.runtime.id;
      if (sender.id && extId && sender.id !== extId) {
        return { trust: "external", tabId: null, url: sender.url || "", origin: "" };
      }
      const url = sender.url || (sender.tab && sender.tab.url) || "";
      const isExtPage = !sender.tab && typeof url === "string" && url.startsWith(`chrome-extension://${extId}/`);
      if (isExtPage || (!sender.tab && sender.id === extId)) {
        return { trust: "extension", tabId: null, url, origin: `chrome-extension://${extId}` };
      }
      const tabId = sender.tab && typeof sender.tab.id === "number" ? sender.tab.id : null;
      return { trust: "content", tabId, url, origin: classifyUrl(url).origin };
    }

    async function assertAuthorized({ sender, capability = "core:read", targetUrl = "" }) {
      const cap = CAPABILITIES[capability];
      if (!cap) throw new KernelError(ERR.INTERNAL, `Unknown capability: ${capability}`);

      const s = classifySender(sender);
      if (s.trust === "external") {
        throw new KernelError(ERR.UNAUTHORIZED, "Tashqi manbadan so'rov taqiqlangan.");
      }
      if (cap.trust === "extension" && s.trust !== "extension" && s.trust !== "internal") {
        // Userscript in-page settings modal is trusted if explicitly marked
        throw new KernelError(ERR.UNAUTHORIZED, `Bu amal faqat kengaytma boshqaruv oynasidan bajariladi (${capability}).`);
      }

      // Extension pages (options/sidePanel/popup) act ON targetUrl, not on their own chrome-extension:// URL
      const urlToCheck = targetUrl || (s.trust === "content" ? s.url : "");
      if (urlToCheck && (capability === "page:script" || capability === "tab:control" || capability === "site:read")) {
        const verdict = evaluateUrl(urlToCheck, capability);
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Xavfsizlik siyosati rad etdi (${verdict.reason}).`, {
            reason: verdict.reason,
            url: verdict.info.origin || verdict.info.host,
            capability,
          });
        }
      }

      const requiredPerms = cap.permissions || [];
      const requiredOrigins = [];
      if (cap.requiresHost && urlToCheck) {
        const info = classifyUrl(urlToCheck);
        if (info.origin && info.category !== "restricted") requiredOrigins.push(info.origin + "/*");
      }
      if (requiredPerms.length || requiredOrigins.length) {
        const check = await hasPermissions(requiredPerms, requiredOrigins);
        if (!check.ok) {
          throw new KernelError(ERR.PERMISSION_MISSING, "Brauzer ruxsati berilmagan.", {
            capability,
            missingPermissions: check.missingPermissions,
            missingOrigins: check.missingOrigins,
          });
        }
      }
      return s;
    }

    // ---- Sliding Token-Bucket Rate Limiter ----
    function checkRateLimit(bucketKey, { capacity = 30, refillPerSec = 1 } = {}) {
      const now = Date.now();
      let b = rateBuckets.get(bucketKey);
      if (!b) {
        b = { tokens: capacity, lastRefill: now };
        rateBuckets.set(bucketKey, b);
      } else {
        const elapsedSec = Math.max(0, (now - b.lastRefill) / 1000);
        b.tokens = Math.min(capacity, b.tokens + elapsedSec * refillPerSec);
        b.lastRefill = now;
      }
      if (b.tokens >= 1) {
        b.tokens -= 1;
        // Bound map size
        if (rateBuckets.size > 400) rateBuckets.delete(rateBuckets.keys().next().value);
        return { allowed: true, remaining: Math.floor(b.tokens) };
      }
      const retryAfterMs = Math.ceil(((1 - b.tokens) / Math.max(0.01, refillPerSec)) * 1000);
      return { allowed: false, remaining: 0, retryAfterMs };
    }

    return {
      CAPABILITIES,
      DEFAULT_POLICY,
      classifyUrl,
      normalizeHostPattern,
      getPolicy,
      loadPolicy,
      setGlobalMode,
      setProtectSensitiveSites,
      setDomainRule,
      evaluateUrl,
      getPermissions,
      hasPermissions,
      classifySender,
      assertAuthorized,
      checkRateLimit,
      async init() {
        await loadPolicy();
      },
      async health() {
        const perms = await getPermissions();
        return {
          ok: true,
          globalMode: cachedPolicy.globalMode,
          protectSensitiveSites: cachedPolicy.protectSensitiveSites,
          ruleCount: Object.keys(cachedPolicy.rules || {}).length,
          capabilities: perms.capabilities,
        };
      },
    };
  }

  const policy = createPolicyEngine();
  kernel.registerService("policy", policy);
  BG.policy = policy;
  BG.createPolicyEngine = createPolicyEngine;
})();
