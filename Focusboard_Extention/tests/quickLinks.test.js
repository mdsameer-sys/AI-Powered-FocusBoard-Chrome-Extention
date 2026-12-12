import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createQuickLinkEntry,
  getLinkMonogram,
  normalizeQuickLinkInput
} from "../src/services/quickLinks";
import {
  loadDashboardState,
  mergeWithDefaults,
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

describe("Quick Links — Validation, Normalization & Persistence", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("normalizes bare domains and full http(s) URLs with optional custom labels", () => {
    expect(normalizeQuickLinkInput("github.com")).toEqual({
      valid: true,
      title: "github.com",
      url: "https://github.com/",
      hostname: "github.com"
    });

    expect(
      normalizeQuickLinkInput("https://www.docs.python.org/3/", "Python Docs")
    ).toEqual({
      valid: true,
      title: "Python Docs",
      url: "https://www.docs.python.org/3/",
      hostname: "docs.python.org"
    });
  });

  it("rejects empty, malformed, and unsafe protocol URLs", () => {
    expect(normalizeQuickLinkInput("").valid).toBe(false);
    expect(normalizeQuickLinkInput("   ").valid).toBe(false);
    expect(normalizeQuickLinkInput("javascript:alert(1)").valid).toBe(false);
    expect(normalizeQuickLinkInput("data:text/html,hi").valid).toBe(false);
    expect(normalizeQuickLinkInput("file:///C:/test.html").valid).toBe(false);
    expect(normalizeQuickLinkInput("chrome://settings").valid).toBe(false);
    expect(normalizeQuickLinkInput("not a url").valid).toBe(false);
    expect(normalizeQuickLinkInput("localhost").valid).toBe(false);
  });

  it("creates Quick Link records and computes monograms cleanly", () => {
    const entry = createQuickLinkEntry("https://notion.so/workspace", "Notion");
    expect(entry.id).toBeTruthy();
    expect(entry.title).toBe("Notion");
    expect(entry.url).toBe("https://notion.so/workspace");
    expect(getLinkMonogram(entry.title, entry.url)).toBe("N");
    expect(getLinkMonogram("", "https://www.github.com")).toBe("G");
  });

  it("persists quickLinks safely and filters unsafe URLs on hydration", async () => {
    const entry = createQuickLinkEntry("github.com", "GitHub");
    await updateStateSection("quickLinks", [entry]);

    const reloaded = await loadDashboardState();
    expect(reloaded.quickLinks).toHaveLength(1);
    expect(reloaded.quickLinks[0].title).toBe("GitHub");

    const sanitized = mergeWithDefaults({
      quickLinks: [
        entry,
        { id: "bad", title: "Bad", url: "javascript:alert(1)", createdAt: 1 }
      ]
    });
    expect(sanitized.quickLinks).toHaveLength(1);
    expect(sanitized.quickLinks[0].id).toBe(entry.id);
  });
});
