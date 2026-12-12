import { useEffect, useId, useRef, useState } from "react";
import { getLocalDateString, isFocusValidForDate } from "../services/focus";

const DATE_CHECK_INTERVAL_MS = 15000;

/**
 * Daily Focus prompt, display, inline edit, and local calendar-day rollover handler.
 */
export function DailyFocus({ dailyFocus, onSaveFocus }) {
  const inputId = useId();
  const inputRef = useRef(null);

  const [todayDate, setTodayDate] = useState(() => getLocalDateString());
  const [draft, setDraft] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const checkDateRollover = () => {
      const current = getLocalDateString();
      setTodayDate((prev) => {
        if (prev !== current) {
          setIsEditing(false);
          setDraft("");
          setError("");
          return current;
        }
        return prev;
      });
    };

    const intervalId = setInterval(checkDateRollover, DATE_CHECK_INTERVAL_MS);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkDateRollover();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", checkDateRollover);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", checkDateRollover);
    };
  }, []);

  const hasFocusToday = isFocusValidForDate(dailyFocus, todayDate);
  const showForm = !hasFocusToday || isEditing;

  const handleStartEdit = () => {
    setDraft(dailyFocus?.text || "");
    setError("");
    setIsEditing(true);
    queueMicrotask(() => {
      inputRef.current?.focus();
    });
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setDraft("");
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) {
      setError("Please enter your main focus for today.");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      await onSaveFocus(trimmed);
      setIsEditing(false);
      setDraft("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save today's focus. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="daily-focus" aria-label="Daily Focus">
      {showForm ? (
        <form className="daily-focus__form" onSubmit={handleSubmit} noValidate>
          <label htmlFor={inputId} className="sr-only">
            {isEditing
              ? "Update today's main focus"
              : "What is your main focus today?"}
          </label>
          <div className="daily-focus__pill-row">
            <div className="daily-focus__pill">
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                className="daily-focus__input"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError("");
                }}
                placeholder={
                  isEditing
                    ? "Update today's main focus..."
                    : "What is your main focus today?"
                }
                maxLength={140}
                autoComplete="off"
              />
              <button
                type="submit"
                className="icon-circle-btn icon-circle-btn--accent"
                disabled={isSaving}
                aria-label="Save Focus"
                title="Save Focus"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </div>
            {isEditing && (
              <button
                type="button"
                className="icon-circle-btn"
                onClick={handleCancelEdit}
                disabled={isSaving}
                aria-label="Cancel editing focus"
                title="Cancel"
              >
                <svg
                  width="15"
                  height="15"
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
            )}
          </div>
          {error && (
            <p className="dashboard-feedback dashboard-feedback--error" role="alert">
              {error}
            </p>
          )}
        </form>
      ) : (
        <div className="daily-focus__display">
          <span className="daily-focus__label">Today&apos;s Main Focus</span>
          <div className="daily-focus__content-row">
            <p className="daily-focus__text">{dailyFocus.text}</p>
            <button
              type="button"
              className="daily-focus__edit-btn"
              onClick={handleStartEdit}
              aria-label="Edit today's main focus"
              title="Edit focus"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
