import { useEffect, useId, useRef, useState } from "react";
import {
  createQuickLinkEntry,
  getLinkMonogram
} from "../services/quickLinks";

function formatDisplayHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Floating right-side Quick Links toggle and animated glass drawer.
 */
export function QuickLinksDrawer({
  links,
  onAddLink,
  onDeleteLink
}) {
  const drawerId = useId();
  const titleId = useId();
  const urlInputId = useId();
  const labelInputId = useId();
  const toggleRef = useRef(null);
  const closeBtnRef = useRef(null);
  const phaseTimerRef = useRef(null);

  // "closed" | "opening" | "open" | "closing"
  const [drawerPhase, setDrawerPhase] = useState("closed");
  const [labelInput, setLabelInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const isVisible = drawerPhase !== "closed";
  const isOpen = drawerPhase === "opening" || drawerPhase === "open";

  useEffect(() => {
    return () => {
      if (phaseTimerRef.current !== null) {
        clearTimeout(phaseTimerRef.current);
      }
    };
  }, []);

  const clearTimer = () => {
    if (phaseTimerRef.current !== null) {
      clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  };

  const handleOpen = () => {
    if (isOpen) return;
    clearTimer();
    setError("");
    setDrawerPhase("opening");
    queueMicrotask(() => {
      closeBtnRef.current?.focus();
    });
    phaseTimerRef.current = setTimeout(() => {
      setDrawerPhase("open");
    }, 900);
  };

  const handleClose = () => {
    if (drawerPhase === "closed" || drawerPhase === "closing") return;
    clearTimer();
    setDrawerPhase("closing");
    phaseTimerRef.current = setTimeout(() => {
      setDrawerPhase("closed");
      toggleRef.current?.focus();
    }, 260);
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    let entry;
    try {
      entry = createQuickLinkEntry(urlInput, labelInput);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid link URL.");
      return;
    }

    setIsSaving(true);
    try {
      await onAddLink(entry);
      setLabelInput("");
      setUrlInput("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save link right now."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      {!isVisible && (
        <button
          ref={toggleRef}
          type="button"
          className="quick-links-toggle"
          onClick={handleOpen}
          aria-expanded={false}
          aria-controls={drawerId}
          aria-label="Open Quick Links panel"
          title="Quick Links"
        >
          <span className="quick-links-toggle__glow" aria-hidden="true" />
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
          <span className="quick-links-toggle__text">Links</span>
        </button>
      )}

      {isVisible && (
        <>
          {drawerPhase === "opening" && (
            <div className="links-fx" aria-hidden="true">
              <div className="links-fx__pulse" />
              <div className="links-fx__beam" />
            </div>
          )}

          <aside
            id={drawerId}
            className={`quick-links-drawer quick-links-drawer--${drawerPhase}`}
            role="region"
            aria-labelledby={titleId}
          >
            <div className="quick-links-drawer__sweep" aria-hidden="true" />

            <div className="quick-links-drawer__header">
              <div className="quick-links-drawer__title-group">
                <span className="quick-links-drawer__dot" aria-hidden="true" />
                <h2 id={titleId} className="quick-links-drawer__title">
                  Quick Links
                </h2>
                <span className="quick-links-drawer__badge">
                  {links.length}
                </span>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                className="quick-links-drawer__close"
                onClick={handleClose}
                aria-label="Close Quick Links panel"
                title="Close"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="quick-links-drawer__list-wrap">
              {links.length === 0 ? (
                <p className="quick-links-drawer__empty">
                  Save your important links below to launch them in one click.
                </p>
              ) : (
                <ul className="quick-links-list">
                  {links.map((link) => (
                    <li key={link.id} className="quick-link-card">
                      <a
                        className="quick-link-card__anchor"
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={link.url}
                      >
                        <span
                          className="quick-link-card__monogram"
                          aria-hidden="true"
                        >
                          {getLinkMonogram(link.title, link.url)}
                        </span>
                        <span className="quick-link-card__meta">
                          <span className="quick-link-card__title">
                            {link.title}
                          </span>
                          <span className="quick-link-card__host">
                            {formatDisplayHost(link.url)}
                          </span>
                        </span>
                        <svg
                          className="quick-link-card__ext"
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                          <polyline points="15 3 21 3 21 9" />
                          <line x1="10" y1="14" x2="21" y2="3" />
                        </svg>
                      </a>

                      <button
                        type="button"
                        className="quick-link-card__delete"
                        onClick={() => onDeleteLink(link.id)}
                        aria-label={`Delete link ${link.title}`}
                        title="Remove link"
                      >
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form
              className="quick-links-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <label htmlFor={labelInputId} className="sr-only">
                Link title (optional)
              </label>
              <input
                id={labelInputId}
                type="text"
                className="quick-links-form__input"
                value={labelInput}
                onChange={(e) => {
                  setLabelInput(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Label (optional, e.g. GitHub)"
                maxLength={50}
                autoComplete="off"
              />

              <div className="quick-links-form__url-row">
                <label htmlFor={urlInputId} className="sr-only">
                  Website URL
                </label>
                <input
                  id={urlInputId}
                  type="text"
                  className="quick-links-form__input quick-links-form__input--url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="https://example.com"
                  maxLength={300}
                  autoComplete="off"
                />
                <button
                  type="submit"
                  className="icon-circle-btn icon-circle-btn--accent icon-circle-btn--sm"
                  disabled={isSaving}
                  aria-label="Save quick link"
                  title="Save link"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>
              </div>

              {error && (
                <p
                  className="dashboard-feedback dashboard-feedback--error"
                  role="alert"
                >
                  {error}
                </p>
              )}
            </form>
          </aside>
        </>
      )}
    </>
  );
}
