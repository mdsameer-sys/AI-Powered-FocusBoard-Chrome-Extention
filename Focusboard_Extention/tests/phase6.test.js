import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatTime } from "../src/components/Clock";
import {
  DEFAULT_STATE,
  loadDashboardState,
  resetAllDashboardState,
  saveDashboardPatch,
  updateStateSection
} from "../src/services/storage";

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

describe("Phase 6 — Clock Preferences & Reset Isolation", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("updates clock preferences without silently deleting tasks or unrelated data", async () => {
    await saveDashboardPatch({
      profile: { name: "Sam" },
      tasks: [{ id: "t1", title: "Important task", completed: false, createdAt: 1 }],
      dailyFocus: { text: "Ship Phase 6", localDate: "2026-12-06" }
    });

    const updated = await updateStateSection("clockSettings", {
      format: "24-hour",
      showSeconds: true,
      showDate: false
    });

    expect(updated.clockSettings).toEqual({
      format: "24-hour",
      showSeconds: true,
      showDate: false
    });
    expect(updated.profile.name).toBe("Sam");
    expect(updated.tasks).toHaveLength(1);
    expect(updated.dailyFocus.text).toBe("Ship Phase 6");

    const sample = new Date(2026, 11, 6, 15, 4, 9);
    const formatted = formatTime(sample, updated.clockSettings);
    expect(formatted).toContain("15");
    expect(formatted).toContain("04");
    expect(formatted).toContain("09");
  });

  it("resets dashboard data to defaults while preserving saved Quick Links", async () => {
    const savedLink = {
      id: "l1",
      title: "GitHub",
      url: "https://github.com/",
      createdAt: 1
    };

    await saveDashboardPatch({
      profile: { name: "Custom User" },
      dailyFocus: { text: "Focus", localDate: "2026-12-06" },
      tasks: [{ id: "t1", title: "Task", completed: true, createdAt: 1 }],
      quickLinks: [savedLink],
      focusMode: { enabled: true },
      blocklist: [{ id: "b1", domain: "youtube.com", enabled: true, createdAt: 1 }],
      clockSettings: { format: "24-hour", showSeconds: true, showDate: false },
      wallpaper: { assetId: "wp-1" }
    });

    const reset = await resetAllDashboardState();
    expect(reset).toEqual({
      ...DEFAULT_STATE,
      quickLinks: [savedLink]
    });

    const reloaded = await loadDashboardState();
    expect(reloaded.quickLinks).toEqual([savedLink]);
    expect(reloaded.profile.name).toBe("MD Sameer");
    expect(reloaded.tasks).toEqual([]);
  });
});
