/**
 * Canonical default application state matching PRD Section 8.4.
 */
export const DEFAULT_STATE = {
  profile: { name: "MD Sameer" },
  dailyFocus: { text: "", localDate: "" },
  tasks: [],
  quickLinks: [],
  focusMode: { enabled: false },
  blocklist: [],
  clockSettings: {
    format: "12-hour",
    showSeconds: false,
    showDate: true
  },
  wallpaper: { assetId: null }
};

const FALLBACK_STORAGE_KEY = "focus_dashboard_state";

function hasChromeStorage() {
  return (
    typeof globalThis !== "undefined" &&
    typeof globalThis.chrome !== "undefined" &&
    Boolean(globalThis.chrome.storage?.local)
  );
}

function normalizeWallpaperMeta(raw) {
  if (!raw || typeof raw !== "object" || typeof raw.assetId !== "string" || !raw.assetId) {
    return { assetId: null };
  }
  return {
    assetId: raw.assetId,
    ...(typeof raw.fileName === "string" ? { fileName: raw.fileName } : {}),
    ...(typeof raw.mimeType === "string" ? { mimeType: raw.mimeType } : {}),
    ...(typeof raw.byteSize === "number" ? { byteSize: raw.byteSize } : {}),
    ...(typeof raw.width === "number" ? { width: raw.width } : {}),
    ...(typeof raw.height === "number" ? { height: raw.height } : {})
  };
}

function normalizeQuickLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return [];
  return rawLinks
    .filter(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        typeof entry.id === "string" &&
        typeof entry.url === "string" &&
        /^https?:\/\//i.test(entry.url.trim())
    )
    .map((entry) => ({
      id: entry.id,
      title:
        typeof entry.title === "string" && entry.title.trim()
          ? entry.title.trim()
          : entry.url.trim(),
      url: entry.url.trim(),
      createdAt: typeof entry.createdAt === "number" ? entry.createdAt : 0
    }));
}

function normalizeBlocklist(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        typeof entry.id === "string" &&
        typeof entry.domain === "string" &&
        entry.domain.trim().length > 0
    )
    .map((entry) => ({
      id: entry.id,
      domain: entry.domain.trim().toLowerCase(),
      enabled: typeof entry.enabled === "boolean" ? entry.enabled : true,
      createdAt: typeof entry.createdAt === "number" ? entry.createdAt : 0
    }));
}

/**
 * Merges persisted partial state with canonical defaults without mutating inputs.
 * @param {Partial<typeof DEFAULT_STATE> | null | undefined} stored
 * @returns {typeof DEFAULT_STATE}
 */
export function mergeWithDefaults(stored) {
  const safe = stored && typeof stored === "object" ? stored : {};
  const rawName =
    typeof safe.profile?.name === "string" && safe.profile.name.trim()
      ? safe.profile.name.trim()
      : DEFAULT_STATE.profile.name;

  return {
    profile: { name: rawName },
    dailyFocus: {
      text: typeof safe.dailyFocus?.text === "string" ? safe.dailyFocus.text : "",
      localDate:
        typeof safe.dailyFocus?.localDate === "string"
          ? safe.dailyFocus.localDate
          : ""
    },
    tasks: Array.isArray(safe.tasks) ? safe.tasks : [],
    quickLinks: normalizeQuickLinks(safe.quickLinks),
    focusMode: {
      enabled: Boolean(safe.focusMode?.enabled)
    },
    blocklist: normalizeBlocklist(safe.blocklist),
    clockSettings: {
      format:
        safe.clockSettings?.format === "24-hour" ? "24-hour" : "12-hour",
      showSeconds: Boolean(safe.clockSettings?.showSeconds),
      showDate:
        typeof safe.clockSettings?.showDate === "boolean"
          ? safe.clockSettings.showDate
          : DEFAULT_STATE.clockSettings.showDate
    },
    wallpaper: normalizeWallpaperMeta(safe.wallpaper)
  };
}

/**
 * Loads the persisted dashboard state merged with defaults.
 * Uses `chrome.storage.local` in Chrome Extension context and `localStorage` in dev preview.
 */
export async function loadDashboardState() {
  try {
    if (hasChromeStorage()) {
      const result = await globalThis.chrome.storage.local.get(
        Object.keys(DEFAULT_STATE)
      );
      return mergeWithDefaults(result);
    }

    if (typeof globalThis.localStorage !== "undefined") {
      const raw = globalThis.localStorage.getItem(FALLBACK_STORAGE_KEY);
      if (raw) {
        return mergeWithDefaults(JSON.parse(raw));
      }
    }
  } catch {
    // Graceful fallback to defaults on storage read errors
  }
  return mergeWithDefaults(null);
}

/**
 * Atomically updates one or more top-level sections of persisted state
 * without disturbing unrelated keys.
 * @param {Partial<typeof DEFAULT_STATE>} patch
 * @returns {Promise<typeof DEFAULT_STATE>}
 */
export async function saveDashboardPatch(patch) {
  if (!patch || typeof patch !== "object") {
    throw new Error("Invalid storage update payload.");
  }

  const current = await loadDashboardState();
  const next = mergeWithDefaults({ ...current, ...patch });

  if (hasChromeStorage()) {
    const keysToWrite = {};
    for (const key of Object.keys(patch)) {
      if (key in next) {
        keysToWrite[key] = next[key];
      }
    }
    await globalThis.chrome.storage.local.set(keysToWrite);
    return next;
  }

  if (typeof globalThis.localStorage !== "undefined") {
    globalThis.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(next));
    return next;
  }

  throw new Error("Local storage is unavailable in this environment.");
}

/**
 * Updates a single top-level key in persisted storage.
 * @template {keyof typeof DEFAULT_STATE} K
 * @param {K} key
 * @param {(typeof DEFAULT_STATE)[K]} value
 */
export async function updateStateSection(key, value) {
  return saveDashboardPatch({ [key]: value });
}

/**
 * Resets dashboard settings, focus, tasks, blocklist, and wallpaper back to defaults
 * while preserving the user's saved Quick Links.
 * @returns {Promise<typeof DEFAULT_STATE>}
 */
export async function resetAllDashboardState() {
  const current = await loadDashboardState();
  const next = mergeWithDefaults({
    quickLinks: current.quickLinks
  });

  if (hasChromeStorage()) {
    await globalThis.chrome.storage.local.set(next);
    return next;
  }

  if (typeof globalThis.localStorage !== "undefined") {
    globalThis.localStorage.setItem(
      FALLBACK_STORAGE_KEY,
      JSON.stringify(next)
    );
    return next;
  }

  throw new Error("Local storage is unavailable in this environment.");
}

/**
 * Subscribes to external storage changes (e.g., across multiple open New Tab pages).
 * Returns an unsubscribe callback.
 * @param {(nextState: typeof DEFAULT_STATE) => void} onChange
 * @returns {() => void}
 */
export function subscribeToStorageChanges(onChange) {
  if (hasChromeStorage() && globalThis.chrome.storage?.onChanged) {
    const listener = (_changes, areaName) => {
      if (areaName === "local") {
        loadDashboardState().then(onChange);
      }
    };
    globalThis.chrome.storage.onChanged.addListener(listener);
    return () => {
      globalThis.chrome.storage.onChanged.removeListener(listener);
    };
  }

  if (typeof globalThis.addEventListener === "function") {
    const listener = (event) => {
      if (event.key === FALLBACK_STORAGE_KEY) {
        loadDashboardState().then(onChange);
      }
    };
    globalThis.addEventListener("storage", listener);
    return () => {
      globalThis.removeEventListener("storage", listener);
    };
  }

  return () => {};
}
