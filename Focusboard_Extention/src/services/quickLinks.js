/**
 * Validates and normalizes a Quick Link entry (`http:` / `https:` only).
 * If title is omitted, derives a clean label from the normalized hostname.
 * @param {string} rawUrl
 * @param {string} [rawTitle]
 * @returns {{ valid: boolean, title?: string, url?: string, hostname?: string, error?: string }}
 */
export function normalizeQuickLinkInput(rawUrl, rawTitle = "") {
  const trimmedUrl = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!trimmedUrl) {
    return { valid: false, error: "Please enter a website URL." };
  }

  if (/\s/.test(trimmedUrl)) {
    return { valid: false, error: "URL cannot contain spaces." };
  }

  const schemeMatch = trimmedUrl.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== "http" && scheme !== "https") {
      return {
        valid: false,
        error: `Unsupported protocol "${scheme}:". Use http:// or https://.`
      };
    }
  }

  const candidate = schemeMatch ? trimmedUrl : `https://${trimmedUrl}`;

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      error: "Enter a valid URL (for example, github.com or https://docs.python.org)."
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Only http:// and https:// links are supported."
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (!hostname || !hostname.includes(".")) {
    return {
      valid: false,
      error: "Enter a valid website domain (for example, github.com)."
    };
  }

  const displayHost = hostname.startsWith("www.")
    ? hostname.slice(4)
    : hostname;
  const trimmedTitle = typeof rawTitle === "string" ? rawTitle.trim() : "";

  return {
    valid: true,
    title: trimmedTitle || displayHost,
    url: parsed.href,
    hostname: displayHost
  };
}

/**
 * Builds a persistent Quick Link record.
 * @param {string} rawUrl
 * @param {string} [rawTitle]
 * @returns {{ id: string, title: string, url: string, createdAt: number }}
 */
export function createQuickLinkEntry(rawUrl, rawTitle = "") {
  const normalized = normalizeQuickLinkInput(rawUrl, rawTitle);
  if (!normalized.valid) {
    throw new Error(normalized.error || "Invalid link URL.");
  }

  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `link-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  return {
    id,
    title: normalized.title,
    url: normalized.url,
    createdAt: Date.now()
  };
}

/**
 * Returns a clean 1-2 character monogram for local badge rendering without remote icon fetches.
 * @param {string} title
 * @param {string} url
 * @returns {string}
 */
export function getLinkMonogram(title, url) {
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  if (cleanTitle) {
    return cleanTitle.slice(0, 1).toUpperCase();
  }
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return (host[0] || "L").toUpperCase();
  } catch {
    return "L";
  }
}
