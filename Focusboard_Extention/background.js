import { buildDynamicBlockingRules } from "./src/services/blocking";
import { DEFAULT_STATE, mergeWithDefaults } from "./src/services/storage";

let reconcileChain = Promise.resolve();

/**
 * Reconciles Chrome dynamic blocking rules with the persisted `focusMode` and `blocklist` state.
 * Clears any stale, duplicate, or conflicting dynamic rules atomically.
 * @param {typeof chrome} [api]
 */
export async function reconcileBlockingRules(api = globalThis.chrome) {
  if (!api?.storage?.local || !api?.declarativeNetRequest) {
    return { removed: 0, added: 0 };
  }

  const stored = await api.storage.local.get(["focusMode", "blocklist"]);
  const state = mergeWithDefaults(stored);
  const existingRules = await api.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existingRules.map((rule) => rule.id);

  const maxRules =
    api.declarativeNetRequest.MAX_NUMBER_OF_DYNAMIC_RULES ?? 5000;
  const addRules = buildDynamicBlockingRules(
    state.focusMode,
    state.blocklist,
    maxRules
  );

  await api.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules
  });

  return { removed: removeRuleIds.length, added: addRules.length };
}

/**
 * Serializes reconciliation calls so rapid storage or lifecycle events cannot race.
 */
export function enqueueReconcile(api = globalThis.chrome) {
  const run = reconcileChain.then(() => reconcileBlockingRules(api));
  reconcileChain = run.catch((err) => {
    console.error("[FocusBoard] Failed to reconcile blocking rules:", err);
  });
  return run;
}

if (
  typeof globalThis.chrome !== "undefined" &&
  globalThis.chrome.runtime &&
  globalThis.chrome.declarativeNetRequest
) {
  globalThis.chrome.runtime.onInstalled.addListener(async (details) => {
    try {
      const existing = await globalThis.chrome.storage.local.get(
        Object.keys(DEFAULT_STATE)
      );

      if (details?.reason === "install") {
        const initial = mergeWithDefaults({
          ...existing,
          focusMode: { enabled: false }
        });
        await globalThis.chrome.storage.local.set(initial);
      } else {
        const merged = mergeWithDefaults(existing);
        await globalThis.chrome.storage.local.set(merged);
      }
    } catch (err) {
      console.error("[FocusBoard] onInstalled initialization failed:", err);
    } finally {
      enqueueReconcile().catch(() => {});
    }
  });

  globalThis.chrome.runtime.onStartup.addListener(() => {
    enqueueReconcile().catch(() => {});
  });

  globalThis.chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && (changes.focusMode || changes.blocklist)) {
      enqueueReconcile().catch(() => {});
    }
  });

  globalThis.chrome.runtime.onMessage.addListener(
    (message, _sender, sendResponse) => {
      if (message?.type === "FOCUSBOARD_RECONCILE_RULES") {
        enqueueReconcile()
          .then((result) => sendResponse({ ok: true, ...result }))
          .catch((err) =>
            sendResponse({
              ok: false,
              error: err instanceof Error ? err.message : String(err)
            })
          );
        return true;
      }
      return false;
    }
  );

  // Reconcile on service worker wakeup to guarantee rules never drift from storage.
  enqueueReconcile().catch(() => {});
}
