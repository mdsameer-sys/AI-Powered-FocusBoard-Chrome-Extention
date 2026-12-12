import { useEffect, useId, useRef, useState } from "react";
import {
  deleteWallpaperBlob,
  formatFileSize,
  MAX_WALLPAPER_MB,
  readOriginalImageDimensions,
  saveWallpaper,
  validateWallpaperFile
} from "../services/wallpaper";

/**
 * Wallpaper upload, preview, apply/replace, and reset-to-default controls.
 * Preserves original uploaded image bytes and dimensions without compression.
 */
export function WallpaperSettings({ wallpaper, onApplyWallpaper, onResetWallpaper }) {
  const inputId = useId();
  const fileInputRef = useRef(null);

  const [stagedFile, setStagedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewMeta, setPreviewMeta] = useState(null);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const clearPreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setStagedFile(null);
    setPreviewUrl("");
    setPreviewMeta(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    setError("");
    setStatusMessage("");

    if (!file) {
      return;
    }

    const check = validateWallpaperFile(file);
    if (!check.valid) {
      clearPreview();
      setError(check.error || "Invalid image file.");
      return;
    }

    try {
      const dimensions = await readOriginalImageDimensions(file);
      const nextPreviewUrl = URL.createObjectURL(file);

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      setStagedFile(file);
      setPreviewUrl(nextPreviewUrl);
      setPreviewMeta({
        fileName: file.name,
        byteSize: file.size,
        width: dimensions.width,
        height: dimensions.height
      });
    } catch (err) {
      clearPreview();
      setError(
        err instanceof Error ? err.message : "Could not preview selected image."
      );
    }
  };

  const handleApply = async () => {
    if (!stagedFile || isApplying) return;

    setIsApplying(true);
    setError("");
    setStatusMessage("");
    const previousAssetId = wallpaper?.assetId ?? null;

    try {
      const savedMeta = await saveWallpaper(stagedFile);
      await onApplyWallpaper(savedMeta);

      if (previousAssetId && previousAssetId !== savedMeta.assetId) {
        deleteWallpaperBlob(previousAssetId).catch(() => {
          // Non-fatal cleanup error; new wallpaper is already active.
        });
      }

      clearPreview();
      setStatusMessage("Wallpaper applied at original quality.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save wallpaper locally. Please try another file."
      );
    } finally {
      setIsApplying(false);
    }
  };

  const handleReset = async () => {
    if (isApplying) return;

    setIsApplying(true);
    setError("");
    setStatusMessage("");
    const previousAssetId = wallpaper?.assetId ?? null;

    try {
      await onResetWallpaper();
      if (previousAssetId) {
        deleteWallpaperBlob(previousAssetId).catch(() => {
          // Non-fatal cleanup error
        });
      }
      clearPreview();
      setStatusMessage("Restored default background.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reset wallpaper right now."
      );
    } finally {
      setIsApplying(false);
    }
  };

  const hasCustomWallpaper = Boolean(wallpaper?.assetId);

  return (
    <section className="settings-section" aria-labelledby="wallpaper-settings-heading">
      <h3 id="wallpaper-settings-heading" className="settings-section__title">
        Wallpaper
      </h3>
      <p className="settings-section__hint">
        Upload a JPG, PNG, or WebP image (up to {MAX_WALLPAPER_MB} MB). Images are
        stored locally at original quality without compression or resizing.
      </p>

      <div className="wallpaper-active-card">
        <span>
          {hasCustomWallpaper
            ? `Active: ${wallpaper.fileName || "Custom image"}${
                wallpaper.width && wallpaper.height
                  ? ` (${wallpaper.width} × ${wallpaper.height})`
                  : ""
              }`
            : "Active: Default background"}
        </span>
        {hasCustomWallpaper && (
          <button
            type="button"
            className="settings-btn settings-btn--danger"
            onClick={handleReset}
            disabled={isApplying}
          >
            Reset to Default
          </button>
        )}
      </div>

      <div className="settings-row">
        <label htmlFor={inputId} className="settings-btn">
          {hasCustomWallpaper ? "Replace Wallpaper" : "Choose Image"}
        </label>
        <input
          ref={fileInputRef}
          id={inputId}
          className="sr-only-input"
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
        />
      </div>

      {previewUrl && previewMeta && (
        <div className="wallpaper-preview">
          <div className="wallpaper-preview__frame">
            <img
              className="wallpaper-preview__img"
              src={previewUrl}
              alt={`Preview of ${previewMeta.fileName}`}
            />
          </div>
          <div className="wallpaper-preview__meta">
            <span>{previewMeta.fileName}</span>
            <span>
              {previewMeta.width} × {previewMeta.height} ·{" "}
              {formatFileSize(previewMeta.byteSize)}
            </span>
          </div>
          <div className="settings-row">
            <button
              type="button"
              className="settings-btn settings-btn--primary"
              onClick={handleApply}
              disabled={isApplying}
            >
              {isApplying ? "Saving..." : "Apply Wallpaper"}
            </button>
            <button
              type="button"
              className="settings-btn"
              onClick={clearPreview}
              disabled={isApplying}
            >
              Cancel Preview
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="settings-feedback settings-feedback--error" role="alert">
          {error}
        </p>
      )}
      {statusMessage && (
        <p className="settings-feedback settings-feedback--success" role="status">
          {statusMessage}
        </p>
      )}
    </section>
  );
}
