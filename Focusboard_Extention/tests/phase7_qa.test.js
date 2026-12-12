import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reconcileBlockingRules } from "../background";
import { getTimeGreeting } from "../src/components/Greeting";
import { createTaskItem, toggleTaskInList } from "../src/hooks/useTasks";
import {
  buildDynamicBlockingRules,
  createBlocklistEntry,
  normalizeDomainInput
} from "../src/services/blocking";
import { isFocusValidForDate, saveDailyFocus } from "../src/services/focus";
import {
  DEFAULT_STATE,
  loadDashboardState,
  resetAllDashboardState,
  updateStateSection
} from "../src/services/storage";
import {
  MAX_WALLPAPER_BYTES,
  saveWallpaper,
  validateWallpaperFile
} from "../src/services/wallpaper";

function createMemoryLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      store.set(k, String(v));
    },
    removeItem: (k) => store.delete(k)
  };
}

describe("Phase 7 — End-to-End QA Verification (PRD Section 11)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("verifies default state, greeting buckets, and live profile update persistence", async () => {
    const initial = await loadDashboardState();
    expect(initial).toEqual(DEFAULT_STATE);
    expect(initial.profile.name).toBe("MD Sameer");
    expect(getTimeGreeting(5)).toBe("Good morning");
    expect(getTimeGreeting(12)).toBe("Good afternoon");
    expect(getTimeGreeting(17)).toBe("Good evening");
    expect(getTimeGreeting(21)).toBe("Welcome back");

    await updateStateSection("profile", { name: "Sameer" });
    const reloaded = await loadDashboardState();
    expect(reloaded.profile.name).toBe("Sameer");
  });

  it("verifies JPG/PNG/WebP wallpaper preservation and error guards", async () => {
    for (const [name, type] of [
      ["a.jpg", "image/jpeg"],
      ["b.png", "image/png"],
      ["c.webp", "image/webp"]
    ]) {
      expect(validateWallpaperFile({ name, type, size: 4096 }).valid).toBe(
        true
      );
    }

    expect(
      validateWallpaperFile({
        name: "huge.webp",
        type: "image/webp",
        size: MAX_WALLPAPER_BYTES + 1
      }).valid
    ).toBe(false);

    const records = new Map();
    vi.stubGlobal("indexedDB", {
      open() {
        const req = {
          result: {
            objectStoreNames: { contains: () => true },
            createObjectStore: () => {},
            close: () => {},
            transaction: () => {
              const tx = {
                oncomplete: null,
                onerror: null,
                onabort: null,
                objectStore: () => ({
                  put: (item) => {
                    records.set(item.assetId, item);
                    queueMicrotask(() => tx.oncomplete?.());
                  }
                })
              };
              return tx;
            }
          },
          onupgradeneeded: null,
          onsuccess: null,
          onerror: null
        };
        queueMicrotask(() => {
          req.onupgradeneeded?.();
          req.onsuccess?.();
        });
        return req;
      }
    });
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:qa",
      revokeObjectURL: vi.fn()
    });
    class MockImg {
      set src(_v) {
        this.naturalWidth = 2560;
        this.naturalHeight = 1440;
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal("Image", MockImg);

    const payload = new Uint8Array(1024).fill(7);
    const file = new File([payload], "wall.webp", { type: "image/webp" });
    const meta = await saveWallpaper(file);
    expect(meta.byteSize).toBe(1024);
    expect(meta.width).toBe(2560);
    expect(meta.height).toBe(1440);
    expect(records.get(meta.assetId).blob).toBe(file);
  });

  it("verifies daily focus midnight rollover leaves unfinished tasks intact", async () => {
    const task = createTaskItem("Review PRD");
    await updateStateSection("tasks", [task]);
    await saveDailyFocus("Focus Day 1", new Date(2026, 11, 6, 23, 50, 0));

    let state = await loadDashboardState();
    expect(isFocusValidForDate(state.dailyFocus, "2026-12-06")).toBe(true);
    expect(isFocusValidForDate(state.dailyFocus, "2026-12-07")).toBe(false);
    expect(state.tasks).toHaveLength(1);

    const toggled = toggleTaskInList(state.tasks, task.id);
    await updateStateSection("tasks", toggled);
    state = await loadDashboardState();
    expect(state.tasks[0].completed).toBe(true);
  });

  it("verifies domain matching isolation and service worker restart reconciliation", async () => {
    const ig = createBlocklistEntry("https://www.instagram.com/explore", []);
    expect(ig.domain).toBe("instagram.com");
    expect(normalizeDomainInput("notinstagram.com").domain).toBe(
      "notinstagram.com"
    );

    const rules = buildDynamicBlockingRules({ enabled: true }, [ig]);
    expect(rules[0].condition.requestDomains).toEqual(["instagram.com"]);
    expect(rules[0].condition.requestDomains).not.toContain("notinstagram.com");

    // Simulate service worker restart reconciling rules directly from storage
    const stored = { focusMode: { enabled: true }, blocklist: [ig] };
    let dynamicRules = [{ id: 999 }];
    const mockChrome = {
      storage: { local: { get: async () => stored } },
      declarativeNetRequest: {
        MAX_NUMBER_OF_DYNAMIC_RULES: 5000,
        getDynamicRules: async () => dynamicRules,
        updateDynamicRules: async ({ removeRuleIds, addRules }) => {
          dynamicRules = dynamicRules
            .filter((r) => !removeRuleIds.includes(r.id))
            .concat(addRules);
        }
      }
    };

    await reconcileBlockingRules(mockChrome);
    expect(dynamicRules).toHaveLength(2);
    expect(dynamicRules[0].action.redirect.extensionPath).toBe(
      "/blocked.html?domain=instagram.com"
    );
  });

  it("verifies full reset restores defaults while preserving saved Quick Links", async () => {
    const link = {
      id: "ql-1",
      title: "Docs",
      url: "https://developer.chrome.com/",
      createdAt: 1
    };
    await updateStateSection("quickLinks", [link]);
    await updateStateSection("focusMode", { enabled: true });

    const reset = await resetAllDashboardState();
    expect(reset.focusMode.enabled).toBe(false);
    expect(reset.profile.name).toBe("MD Sameer");
    expect(reset.quickLinks).toEqual([link]);
  });
});
