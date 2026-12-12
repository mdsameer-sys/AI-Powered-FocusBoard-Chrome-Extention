/**
 * Default website suggestions from PRD Section 5.2.
 * Suggestions never become active blocking rules until explicitly added/enabled
 * and Focus Mode is ON.
 */
export const DEFAULT_SUGGESTIONS = [
  { label: "Instagram", domain: "instagram.com" },
  { label: "YouTube", domain: "youtube.com" },
  { label: "LinkedIn", domain: "linkedin.com" },
  { label: "Reddit", domain: "reddit.com" },
  { label: "Facebook", domain: "facebook.com" },
  { label: "X", domain: "x.com" },
  { label: "Pinterest", domain: "pinterest.com" },
  { label: "Netflix", domain: "netflix.com" },
  { label: "Twitch", domain: "twitch.tv" },
  { label: "Snapchat", domain: "snapchat.com" }
];

export const DEFAULT_MAX_DYNAMIC_RULES = 5000;

export const MOTIVATIONAL_MESSAGES = [
  "There Is No Tomorrow.",
  "Be disciplined: do what you hate to do, but do it like you love it."
];

const SUBRESOURCE_BLOCK_TYPES = [
  "sub_frame",
  "script",
  "xmlhttprequest",
  "media",
  "websocket",
  "other"
];

const DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD_REGEX = /^(?:[a-z]{2,63}|xn--[a-z0-9]{2,59})$/;

/**
 * Validates and normalizes a domain or URL input into a canonical lowercase hostname.
 * Strips leading `www.` so `www.youtube.com` and `youtube.com` normalize uniformly.
 * @param {string} rawInput
 * @returns {{ valid: boolean, domain?: string, error?: string }}
 */
export function normalizeDomainInput(rawInput) {
  const trimmed = typeof rawInput === "string" ? rawInput.trim() : "";
  if (!trimmed) {
    return { valid: false, error: "Please enter a website domain or URL." };
  }

  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      error: "Website domain cannot contain spaces."
    };
  }

  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== "http" && scheme !== "https") {
      return {
        valid: false,
        error: `Unsupported protocol "${scheme}:". Use a domain or http(s) URL.`
      };
    }
  }

  const candidateUrl = schemeMatch ? trimmed : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return {
      valid: false,
      error: "Enter a valid website domain or URL (for example, instagram.com)."
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Unsupported protocol. Use a domain or http(s) URL."
    };
  }

  let hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (hostname.startsWith("www.")) {
    hostname = hostname.slice(4);
  }

  if (!hostname || hostname.length > 253 || !hostname.includes(".")) {
    return {
      valid: false,
      error: "Enter a valid domain name (for example, youtube.com)."
    };
  }

  const labels = hostname.split(".");
  const tld = labels[labels.length - 1];
  const allLabelsValid = labels.every((label) => DOMAIN_LABEL_REGEX.test(label));

  if (!allLabelsValid || !TLD_REGEX.test(tld)) {
    return {
      valid: false,
      error: `"${hostname}" is not a valid website domain.`
    };
  }

  return { valid: true, domain: hostname };
}

/**
 * Checks whether a normalized domain already exists in the blocklist.
 * @param {Array<{ id: string, domain: string }>} blocklist
 * @param {string} domain
 * @param {string | null} [excludeId]
 * @returns {boolean}
 */
export function isDuplicateDomain(blocklist, domain, excludeId = null) {
  if (!Array.isArray(blocklist)) return false;
  return blocklist.some(
    (entry) => entry && entry.id !== excludeId && entry.domain === domain
  );
}

/**
 * Validates, deduplicates, and creates a new blocklist entry.
 * @param {string} rawInput
 * @param {Array} existingBlocklist
 * @returns {{ id: string, domain: string, enabled: boolean, createdAt: number }}
 */
export function createBlocklistEntry(rawInput, existingBlocklist = []) {
  const result = normalizeDomainInput(rawInput);
  if (!result.valid) {
    throw new Error(result.error || "Invalid domain.");
  }

  if (isDuplicateDomain(existingBlocklist, result.domain)) {
    throw new Error(`"${result.domain}" is already in your blocklist.`);
  }

  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `site-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  return {
    id,
    domain: result.domain,
    enabled: true,
    createdAt: Date.now()
  };
}

/**
 * Safely parses and validates the `?domain=` query parameter from `blocked.html`.
 * Returns `null` if missing or invalid so untrusted strings are never displayed or redirected.
 * @param {string} search
 * @returns {string | null}
 */
export function parseBlockedDomainParam(search) {
  try {
    const params = new URLSearchParams(typeof search === "string" ? search : "");
    const raw = params.get("domain");
    if (!raw) return null;
    const normalized = normalizeDomainInput(raw);
    return normalized.valid ? normalized.domain : null;
  } catch {
    return null;
  }
}

/**
 * Selects one of the two PRD-required motivational messages for a blocked-page display.
 * @param {number} [randomValue]
 * @returns {string}
 */
export function selectMotivationalMessage(randomValue = Math.random()) {
  const safeVal =
    typeof randomValue === "number" && Number.isFinite(randomValue)
      ? Math.min(Math.max(randomValue, 0), 0.999999)
      : 0;
  const index = Math.floor(safeVal * MOTIVATIONAL_MESSAGES.length);
  return MOTIVATIONAL_MESSAGES[index];
}

/**
 * Builds deterministic `chrome.declarativeNetRequest` dynamic rules from persisted state.
 * - Returns `[]` whenever Focus Mode is OFF.
 * - Redirects `main_frame` navigations to `/blocked.html?domain=...` (never matching `chrome-extension://`).
 * - Blocks subresources on the same domain so cached Service Workers cannot fetch app data.
 * @param {{ enabled?: boolean } | null | undefined} focusMode
 * @param {Array<{ domain?: string, enabled?: boolean }>} blocklist
 * @param {number} [maxRules]
 */
export function buildDynamicBlockingRules(
  focusMode,
  blocklist,
  maxRules = DEFAULT_MAX_DYNAMIC_RULES
) {
  if (!focusMode?.enabled || !Array.isArray(blocklist)) {
    return [];
  }

  const limit =
    Number.isInteger(maxRules) && maxRules > 0
      ? maxRules
      : DEFAULT_MAX_DYNAMIC_RULES;

  const seen = new Set();
  const rules = [];

  for (const entry of blocklist) {
    if (!entry || entry.enabled !== true || typeof entry.domain !== "string") {
      continue;
    }

    const normalized = normalizeDomainInput(entry.domain);
    if (!normalized.valid || seen.has(normalized.domain)) {
      continue;
    }

    if (rules.length >= limit) {
      break;
    }

    seen.add(normalized.domain);

    rules.push({
      id: rules.length + 1,
      priority: 2,
      action: {
        type: "redirect",
        redirect: {
          extensionPath: `/blocked.html?domain=${encodeURIComponent(
            normalized.domain
          )}`
        }
      },
      condition: {
        requestDomains: [normalized.domain],
        resourceTypes: ["main_frame"]
      }
    });

    if (rules.length < limit) {
      rules.push({
        id: rules.length + 1,
        priority: 1,
        action: { type: "block" },
        condition: {
          requestDomains: [normalized.domain],
          resourceTypes: SUBRESOURCE_BLOCK_TYPES
        }
      });
    }
  }

  return rules;
}
