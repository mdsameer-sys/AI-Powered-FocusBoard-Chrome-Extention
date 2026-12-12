import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_STATE,
  loadDashboardState,
  mergeWithDefaults,
  saveDashboardPatch,
  updateStateSection
} from "../src/services/storage";
import {
  deleteWallpaperBlob,
  formatFileSize,
  getWallpaperBlob,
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

function createMockIndexedDb() {
  const records = new Map();
  return {
    records,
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
              error: null,
              objectStore: () => ({
                put: (item) => {
                  records.set(item.assetId, item);
                  queueMicrotask(() => tx.oncomplete?.());
                },
                get: (key) => {
                  const getReq = { result: records.get(key), onsuccess: null, onerror: null };
                  queueMicrotask(() => getReq.onsuccess?.());
                  return getReq;
                },
                delete: (key) => {
                  records.delete(key);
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
  };
}

describe("Phase 2 — Storage CRUD & Isolation", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("updates profile name without disturbing unrelated keys", async () => {
    await saveDashboardPatch({
      tasks: [{ id: "t1", title: "Keep me", completed: false, createdAt: 1 }],
      dailyFocus: { text: "Ship Phase 2", localDate: "2026-12-05" }
    });

    const updated = await updateStateSection("profile", { name: "Alex" });
    expect(updated.profile.name).toBe("Alex");
    expect(updated.tasks).toHaveLength(1);
    expect(updated.dailyFocus.text).toBe("Ship Phase 2");

    const reloaded = await loadDashboardState();
    expect(reloaded.profile.name).toBe("Alex");
    expect(reloaded.tasks[0].title).toBe("Keep me");
  });

  it("preserves wallpaper metadata alongside assetId and resets cleanly", async () => {
    const updated = await updateStateSection("wallpaper", {
      assetId: "asset-123",
      fileName: "sky.png",
      mimeType: "image/png",
      byteSize: 2048,
      width: 3840,
      height: 2160
    });
    expect(updated.wallpaper.assetId).toBe("asset-123");
    expect(updated.wallpaper.width).toBe(3840);

    const reset = await updateStateSection("wallpaper", { assetId: null });
    expect(reset.wallpaper).toEqual(DEFAULT_STATE.wallpaper);
    expect(mergeWithDefaults(reset).wallpaper.assetId).toBeNull();
  });
});

describe("Phase 2 — Wallpaper Validation & Original Quality Preservation", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("accepts JPG, PNG, and WebP files within size limit", () => {
    expect(
      validateWallpaperFile({ name: "photo.jpg", type: "image/jpeg", size: 1024 }).valid
    ).toBe(true);
    expect(
      validateWallpaperFile({ name: "photo.png", type: "image/png", size: 2048 }).valid
    ).toBe(true);
    expect(
      validateWallpaperFile({ name: "photo.webp", type: "image/webp", size: 4096 }).valid
    ).toBe(true);
    expect(
      validateWallpaperFile({ name: "fallback.jpeg", type: "", size: 512 }).mimeType
    ).toBe("image/jpeg");
  });

  it("rejects unsupported formats, empty files, and oversized images", () => {
    const badType = validateWallpaperFile({
      name: "anim.gif",
      type: "image/gif",
      size: 1024
    });
    expect(badType.valid).toBe(false);
    expect(badType.error).toMatch(/JPG, PNG, or WebP/i);

    const empty = validateWallpaperFile({
      name: "empty.png",
      type: "image/png",
      size: 0
    });
    expect(empty.valid).toBe(false);

    const oversized = validateWallpaperFile({
      name: "huge.png",
      type: "image/png",
      size: MAX_WALLPAPER_BYTES + 1
    });
    expect(oversized.valid).toBe(false);
    expect(oversized.error).toMatch(/no compression/i);
  });

  it("formats file sizes clearly", () => {
    expect(formatFileSize(500)).toBe("500 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.00 MB");
  });

  it("stores exact unmodified image blob and original dimensions in IndexedDB", async () => {
    const mockDb = createMockIndexedDb();
    vi.stubGlobal("indexedDB", mockDb);

    const originalBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 42, 99]);
    const rawFile = new File([originalBytes], "ultra-hd.png", {
      type: "image/png"
    });

    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:mock-preview",
      revokeObjectURL: vi.fn()
    });

    class MockImage {
      set src(_val) {
        this.naturalWidth = 3840;
        this.naturalHeight = 2160;
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal("Image", MockImage);

    const savedMeta = await saveWallpaper(rawFile);
    expect(savedMeta.fileName).toBe("ultra-hd.png");
    expect(savedMeta.mimeType).toBe("image/png");
    expect(savedMeta.byteSize).toBe(originalBytes.byteLength);
    expect(savedMeta.width).toBe(3840);
    expect(savedMeta.height).toBe(2160);

    const storedBlob = await getWallpaperBlob(savedMeta.assetId);
    expect(storedBlob).toBe(rawFile);
    expect(storedBlob.size).toBe(originalBytes.byteLength);

    await deleteWallpaperBlob(savedMeta.assetId);
    expect(await getWallpaperBlob(savedMeta.assetId)).toBeNull();
  });
});
