import { useEffect, useId, useRef, useState } from "react";
import { BlocklistManager } from "./BlocklistManager";
import { WallpaperSettings } from "./WallpaperSettings";
import "../styles/settings.css";

const SETTINGS_TABS = [
  { id: "general", label: "Profile & Clock" },
  { id: "wallpaper", label: "Wallpaper" },
  { id: "focus", label: "Focus & Blocklist" },
  { id: "reset", label: "Reset" }
];

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Consolidated Settings modal dialog with accessible tabs, Clock preferences,
 * Focus Mode toggle + Blocklist, Wallpaper settings, and confirmed Reset controls.
 */
export function SettingsModal({
  isOpen,
  onClose,
  profileName,
  clockSettings,
  wallpaper,
  blocklist,
  focusModeEnabled,
  tasksCount,
  completedTasksCount,
  onSaveProfileName,
  onUpdateClockSettings,
  onApplyWallpaper,
  onResetWallpaper,
  onToggleFocusMode,
  onUpdateBlocklist,
  onClearBlocklist,
  onClearTasks,
  onResetAll
}) {
  const titleId = useId();
  const nameInputId = useId();
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const cancelConfirmButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const pendingResetRef = useRef(null);
  const wasOpenRef = useRef(false);

  const [activeTab, setActiveTab] = useState("general");
  const [nameInput, setNameInput] = useState(profileName);
  const [nameError, setNameError] = useState("");
  const [nameSaved, setNameSaved] = useState(false);
  const [isSavingName, setIsSavingName] = useState(false);
  const [clockError, setClockError] = useState("");
  const [pendingReset, setPendingReset] = useState(null);
  const [isResetting, setIsResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    pendingResetRef.current = pendingReset;
    if (pendingReset) {
      queueMicrotask(() => {
        cancelConfirmButtonRef.current?.focus();
      });
    }
  }, [pendingReset]);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setNameInput(profileName);
      setNameError("");
      setNameSaved(false);
      setClockError("");
      setPendingReset(null);
      setResetMessage("");
      setResetError("");
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, profileName]);

  useEffect(() => {
    if (!isOpen) return undefined;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (pendingResetRef.current) {
          setPendingReset(null);
          return;
        }
        onCloseRef.current?.();
        return;
      }

      if (event.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    const trimmed = nameInput.trim();
    setNameSaved(false);

    if (!trimmed) {
      setNameError("Please enter a display name.");
      return;
    }

    setIsSavingName(true);
    setNameError("");

    try {
      await onSaveProfileName(trimmed);
      setNameSaved(true);
    } catch (err) {
      setNameError(
        err instanceof Error
          ? err.message
          : "Unable to save display name. Please try again."
      );
    } finally {
      setIsSavingName(false);
    }
  };

  const handleClockChange = async (patch) => {
    setClockError("");
    try {
      await onUpdateClockSettings(patch);
    } catch (err) {
      setClockError(
        err instanceof Error
          ? err.message
          : "Unable to update clock preferences."
      );
    }
  };

  const handleTabKeyDown = (event, index) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      const next = SETTINGS_TABS[(index + 1) % SETTINGS_TABS.length];
      setActiveTab(next.id);
      queueMicrotask(() => {
        document.getElementById(`settings-tab-${next.id}`)?.focus();
      });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      const prev =
        SETTINGS_TABS[(index - 1 + SETTINGS_TABS.length) % SETTINGS_TABS.length];
      setActiveTab(prev.id);
      queueMicrotask(() => {
        document.getElementById(`settings-tab-${prev.id}`)?.focus();
      });
    }
  };

  const resetDefinitions = {
    wallpaper: {
      title: "Reset Wallpaper to Default",
      description:
        "Removes your uploaded wallpaper image and restores the default backdrop. Your profile, focus, tasks, links, and blocklist stay intact.",
      confirmLabel: "Reset Wallpaper",
      disabled: !wallpaper?.assetId,
      execute: async () => {
        await onResetWallpaper();
        return "Default wallpaper restored.";
      }
    },
    completedTasks: {
      title: "Clear Completed Tasks",
      description:
        "Permanently deletes finished tasks while keeping unfinished tasks and all other settings.",
      confirmLabel: "Clear Completed",
      disabled: completedTasksCount === 0,
      execute: async () => {
        await onClearTasks("completed");
        return "Completed tasks cleared.";
      }
    },
    allTasks: {
      title: "Clear All Tasks",
      description:
        "Permanently deletes every task in your task list. Other settings and data stay intact.",
      confirmLabel: "Clear All Tasks",
      disabled: tasksCount === 0,
      execute: async () => {
        await onClearTasks("all");
        return "All tasks cleared.";
      }
    },
    blocklist: {
      title: "Clear Website Blocklist",
      description:
        "Removes all blocked websites and immediately clears active blocking rules. Tasks and other settings stay intact.",
      confirmLabel: "Clear Blocklist",
      disabled: blocklist.length === 0,
      execute: async () => {
        await onClearBlocklist();
        return "Website blocklist cleared.";
      }
    },
    allData: {
      title: "Reset All Settings & Data",
      description:
        "Restores defaults for profile (MD Sameer), clock, wallpaper, Focus Mode (OFF), daily focus, tasks, and blocklist. Your saved Quick Links stay intact.",
      confirmLabel: "Reset Everything",
      disabled: false,
      execute: async () => {
        await onResetAll();
        setNameInput("MD Sameer");
        return "Settings and dashboard data reset to defaults (Quick Links preserved).";
      }
    }
  };

  const handleConfirmReset = async () => {
    if (!pendingReset || isResetting) return;
    const def = resetDefinitions[pendingReset];
    if (!def) return;

    setIsResetting(true);
    setResetError("");
    setResetMessage("");

    try {
      const msg = await def.execute();
      setPendingReset(null);
      setResetMessage(msg);
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : "Reset failed. Please try again."
      );
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div
      className="settings-modal__backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        className="settings-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="settings-modal__header">
          <h2 id={titleId} className="settings-modal__title">
            Settings
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="settings-modal__close"
            onClick={onClose}
            aria-label="Close settings"
          >
            <svg
              width="18"
              height="18"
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
        </div>

        <div className="settings-tabs" role="tablist" aria-label="Settings sections">
          {SETTINGS_TABS.map((tab, index) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`settings-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`settings-panel-${tab.id}`}
                className={`settings-tab${selected ? " settings-tab--active" : ""}`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPendingReset(null);
                  setResetMessage("");
                  setResetError("");
                }}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="settings-modal__body">
          {activeTab === "general" && (
            <div
              id="settings-panel-general"
              role="tabpanel"
              aria-labelledby="settings-tab-general"
              className="settings-tabpanel"
            >
              <section
                className="settings-section"
                aria-labelledby="profile-settings-heading"
              >
                <h3
                  id="profile-settings-heading"
                  className="settings-section__title"
                >
                  Profile
                </h3>
                <form
                  className="settings-field"
                  onSubmit={handleProfileSubmit}
                  noValidate
                >
                  <label htmlFor={nameInputId} className="settings-field__label">
                    Display Name
                  </label>
                  <div className="settings-row">
                    <input
                      id={nameInputId}
                      type="text"
                      className="settings-input"
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        setNameError("");
                        setNameSaved(false);
                      }}
                      placeholder="Enter your name"
                      maxLength={60}
                    />
                    <button
                      type="submit"
                      className="settings-btn settings-btn--primary"
                      disabled={isSavingName}
                    >
                      {isSavingName ? "Saving..." : "Save Name"}
                    </button>
                  </div>
                  {nameError && (
                    <p
                      className="settings-feedback settings-feedback--error"
                      role="alert"
                    >
                      {nameError}
                    </p>
                  )}
                  {nameSaved && (
                    <p
                      className="settings-feedback settings-feedback--success"
                      role="status"
                    >
                      Display name updated.
                    </p>
                  )}
                </form>
              </section>

              <section
                className="settings-section"
                aria-labelledby="clock-settings-heading"
              >
                <h3
                  id="clock-settings-heading"
                  className="settings-section__title"
                >
                  Clock
                </h3>
                <p className="settings-section__hint">
                  Customize how time and date appear on your dashboard.
                </p>

                <div className="settings-field">
                  <span className="settings-field__label">Time Format</span>
                  <div
                    className="settings-segmented"
                    role="group"
                    aria-label="Clock time format"
                  >
                    <button
                      type="button"
                      className={`settings-segmented__btn${
                        clockSettings?.format !== "24-hour"
                          ? " settings-segmented__btn--active"
                          : ""
                      }`}
                      aria-pressed={clockSettings?.format !== "24-hour"}
                      onClick={() => handleClockChange({ format: "12-hour" })}
                    >
                      12-hour
                    </button>
                    <button
                      type="button"
                      className={`settings-segmented__btn${
                        clockSettings?.format === "24-hour"
                          ? " settings-segmented__btn--active"
                          : ""
                      }`}
                      aria-pressed={clockSettings?.format === "24-hour"}
                      onClick={() => handleClockChange({ format: "24-hour" })}
                    >
                      24-hour
                    </button>
                  </div>
                </div>

                <label className="settings-toggle-row">
                  <span className="settings-toggle-row__text">
                    <span className="settings-toggle-row__title">
                      Show seconds
                    </span>
                    <span className="settings-toggle-row__desc">
                      Display live seconds on the clock.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    className="settings-toggle-checkbox"
                    checked={Boolean(clockSettings?.showSeconds)}
                    onChange={(e) =>
                      handleClockChange({ showSeconds: e.target.checked })
                    }
                  />
                </label>

                <label className="settings-toggle-row">
                  <span className="settings-toggle-row__text">
                    <span className="settings-toggle-row__title">Show date</span>
                    <span className="settings-toggle-row__desc">
                      Display the current local day and date below the clock.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    className="settings-toggle-checkbox"
                    checked={clockSettings?.showDate !== false}
                    onChange={(e) =>
                      handleClockChange({ showDate: e.target.checked })
                    }
                  />
                </label>

                {clockError && (
                  <p
                    className="settings-feedback settings-feedback--error"
                    role="alert"
                  >
                    {clockError}
                  </p>
                )}
              </section>
            </div>
          )}

          {activeTab === "wallpaper" && (
            <div
              id="settings-panel-wallpaper"
              role="tabpanel"
              aria-labelledby="settings-tab-wallpaper"
              className="settings-tabpanel"
            >
              <WallpaperSettings
                wallpaper={wallpaper}
                onApplyWallpaper={onApplyWallpaper}
                onResetWallpaper={onResetWallpaper}
              />
            </div>
          )}

          {activeTab === "focus" && (
            <div
              id="settings-panel-focus"
              role="tabpanel"
              aria-labelledby="settings-tab-focus"
              className="settings-tabpanel"
            >
              <section
                className="settings-section"
                aria-labelledby="focus-mode-settings-heading"
              >
                <div className="blocklist-header">
                  <h3
                    id="focus-mode-settings-heading"
                    className="settings-section__title"
                  >
                    Focus Mode
                  </h3>
                  <span
                    className={`blocklist-status${
                      focusModeEnabled ? " blocklist-status--active" : ""
                    }`}
                  >
                    {focusModeEnabled ? "FOCUS MODE ACTIVE" : "Inactive"}
                  </span>
                </div>
                <div className="settings-toggle-row settings-toggle-row--card">
                  <span className="settings-toggle-row__text">
                    <span className="settings-toggle-row__title">
                      Enable Website Blocking
                    </span>
                    <span className="settings-toggle-row__desc">
                      {focusModeEnabled
                        ? "Enabled blocklist websites redirect to your motivational blocked page."
                        : "All websites are currently accessible normally."}
                    </span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={focusModeEnabled}
                    aria-label="Toggle Focus Mode"
                    className={`settings-switch${
                      focusModeEnabled ? " settings-switch--active" : ""
                    }`}
                    onClick={() => onToggleFocusMode(!focusModeEnabled)}
                  >
                    <span className="settings-switch__thumb" />
                  </button>
                </div>
              </section>

              <BlocklistManager
                blocklist={blocklist}
                focusModeEnabled={focusModeEnabled}
                onUpdateBlocklist={onUpdateBlocklist}
              />
            </div>
          )}

          {activeTab === "reset" && (
            <div
              id="settings-panel-reset"
              role="tabpanel"
              aria-labelledby="settings-tab-reset"
              className="settings-tabpanel"
            >
              <section
                className="settings-section"
                aria-labelledby="reset-settings-heading"
              >
                <h3
                  id="reset-settings-heading"
                  className="settings-section__title"
                >
                  Reset Data
                </h3>
                <p className="settings-section__hint">
                  Choose what you want to reset. Changing normal settings never
                  deletes your tasks or unrelated data, and destructive resets
                  always ask for confirmation first.
                </p>

                <div className="reset-list">
                  {Object.entries(resetDefinitions).map(([key, item]) => {
                    const isConfirming = pendingReset === key;
                    return (
                      <div
                        key={key}
                        className={`reset-item${
                          isConfirming ? " reset-item--confirming" : ""
                        }`}
                      >
                        {isConfirming ? (
                          <div
                            className="reset-item__confirm"
                            role="alertdialog"
                            aria-labelledby={`reset-confirm-title-${key}`}
                            aria-describedby={`reset-confirm-desc-${key}`}
                          >
                            <div className="reset-item__info">
                              <span
                                id={`reset-confirm-title-${key}`}
                                className="reset-confirm-card__title"
                              >
                                Confirm: {item.title}
                              </span>
                              <span
                                id={`reset-confirm-desc-${key}`}
                                className="reset-confirm-card__desc"
                              >
                                {item.description}
                              </span>
                            </div>
                            <div className="settings-row">
                              <button
                                type="button"
                                className="settings-btn settings-btn--danger settings-btn--sm"
                                onClick={handleConfirmReset}
                                disabled={isResetting}
                              >
                                {isResetting ? "Resetting..." : item.confirmLabel}
                              </button>
                              <button
                                ref={cancelConfirmButtonRef}
                                type="button"
                                className="settings-btn settings-btn--sm"
                                onClick={() => setPendingReset(null)}
                                disabled={isResetting}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="reset-item__info">
                              <span className="reset-item__title">{item.title}</span>
                              <span className="reset-item__desc">
                                {item.description}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="settings-btn settings-btn--danger settings-btn--sm"
                              disabled={item.disabled || isResetting}
                              onClick={() => {
                                setResetMessage("");
                                setResetError("");
                                setPendingReset(key);
                              }}
                            >
                              Reset
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {resetMessage && (
                  <p
                    className="settings-feedback settings-feedback--success"
                    role="status"
                  >
                    {resetMessage}
                  </p>
                )}
                {resetError && (
                  <p
                    className="settings-feedback settings-feedback--error"
                    role="alert"
                  >
                    {resetError}
                  </p>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
