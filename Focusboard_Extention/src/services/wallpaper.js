const DB_NAME = "focus-dashboard-assets";
const DB_VERSION = 1;
const STORE_NAME = "wallpapers";

export const MAX_WALLPAPER_MB = 25;
export const MAX_WALLPAPER_BYTES = MAX_WALLPAPER_MB * 1024 * 1024;

export const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp"
]);

const EXTENSION_TO_MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};

/**
 * Formats byte counts into a concise human-readable label.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validates file type, non-empty size, and explicit max size without altering the file.
 * @param {File | Blob | null | undefined} file
 * @returns {{ valid: boolean, error?: string, mimeType?: string }}
 */
export function validateWallpaperFile(file) {
  if (!file || typeof file.size !== "number") {
    return { valid: false, error: "Please select an image file." };
  }

  const rawType = typeof file.type === "string" ? file.type.toLowerCase() : "";
  const rawName = typeof file.name === "string" ? file.name.toLowerCase() : "";
  const extMatch = rawName.match(/\.(jpg|jpeg|png|webp)$/);
  const extMime = extMatch ? EXTENSION_TO_MIME[`.${extMatch[1]}`] : "";

  let resolvedMime = "";
  if (ALLOWED_MIME_TYPES.has(rawType)) {
    resolvedMime = rawType;
  } else if (!rawType && extMime) {
    resolvedMime = extMime;
  } else {
    return {
      valid: false,
      error: "Unsupported file type. Please choose a JPG, PNG, or WebP image."
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: "The selected file is empty and cannot be used as a wallpaper."
    };
  }

  if (file.size > MAX_WALLPAPER_BYTES) {
    return {
      valid: false,
      error: `Image is ${formatFileSize(file.size)}, which exceeds the ${MAX_WALLPAPER_MB} MB limit. Please choose a smaller image file (no compression will be applied).`
    };
  }

  return { valid: true, mimeType: resolvedMime };
}

/**
 * Verifies the image decodes cleanly and reads its original natural dimensions
 * without modifying, resizing, or drawing the image onto a canvas.
 * @param {Blob} file
 * @returns {Promise<{ width: number, height: number }>}
 */
export function readOriginalImageDimensions(file) {
  return new Promise((resolve, reject) => {
    if (
      typeof URL === "undefined" ||
      typeof URL.createObjectURL !== "function" ||
      typeof Image === "undefined"
    ) {
      reject(new Error("Image preview is unavailable in this environment."));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      URL.revokeObjectURL(objectUrl);

      if (!width || !height) {
        reject(
          new Error("The selected image has invalid dimensions or is corrupted.")
        );
        return;
      }
      resolve({ width, height });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          "Could not read the selected image. The file may be corrupted or unsupported."
        )
      );
    };

    img.src = objectUrl;
  });
}

function openWallpaperDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB storage is unavailable in this browser."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "assetId" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        request.error || new Error("Unable to open local wallpaper storage.")
      );
  });
}

function mapStorageError(err) {
  if (
    err?.name === "QuotaExceededError" ||
    err?.code === 22 ||
    err?.code === 1014
  ) {
    return new Error(
      "Not enough local browser storage available for this image. Please choose a smaller file (original quality is never degraded)."
    );
  }
  return err instanceof Error
    ? err
    : new Error("Failed to save wallpaper locally.");
}

/**
 * Validates, verifies readability, and stores the exact unmodified image Blob
 * in IndexedDB. Never compresses, downscales, or recompresses the upload.
 * @param {File} file
 * @returns {Promise<{ assetId: string, fileName: string, mimeType: string, byteSize: number, width: number, height: number }>}
 */
export async function saveWallpaper(file) {
  const check = validateWallpaperFile(file);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const { width, height } = await readOriginalImageDimensions(file);

  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      if (
        typeof estimate.quota === "number" &&
        typeof estimate.usage === "number"
      ) {
        const available = estimate.quota - estimate.usage;
        if (available > 0 && file.size > available) {
          throw new Error(
            "Available browser storage is too low for this image. Please free space or choose a smaller file."
          );
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("browser storage")) {
        throw err;
      }
    }
  }

  const assetId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `wp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const db = await openWallpaperDb();

  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put({
        assetId,
        blob: file,
        fileName: typeof file.name === "string" ? file.name : "wallpaper",
        mimeType: check.mimeType,
        byteSize: file.size,
        width,
        height,
        createdAt: Date.now()
      });

      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(mapStorageError(tx.error));
      tx.onerror = () => reject(mapStorageError(tx.error));
    });
  } finally {
    db.close();
  }

  return {
    assetId,
    fileName: typeof file.name === "string" ? file.name : "wallpaper",
    mimeType: check.mimeType,
    byteSize: file.size,
    width,
    height
  };
}

/**
 * Retrieves the stored original-quality wallpaper Blob from IndexedDB.
 * @param {string | null | undefined} assetId
 * @returns {Promise<Blob | null>}
 */
export async function getWallpaperBlob(assetId) {
  if (!assetId) return null;

  const db = await openWallpaperDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(assetId);
      req.onsuccess = () => resolve(req.result?.blob ?? null);
      req.onerror = () =>
        reject(req.error || new Error("Unable to read stored wallpaper."));
    });
  } finally {
    db.close();
  }
}

/**
 * Removes a wallpaper Blob from IndexedDB by assetId.
 * @param {string | null | undefined} assetId
 */
export async function deleteWallpaperBlob(assetId) {
  if (!assetId) return;

  const db = await openWallpaperDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(assetId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
