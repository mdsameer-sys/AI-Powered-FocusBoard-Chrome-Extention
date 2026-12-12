import { useCallback, useEffect, useRef, useState } from "react";
import { Clock } from "../components/Clock";
import { DailyFocus } from "../components/DailyFocus";
import { FocusToggle } from "../components/FocusToggle";
import { Greeting } from "../components/Greeting";
import { QuickLinksDrawer } from "../components/QuickLinksDrawer";
import { SettingsModal } from "../components/SettingsModal";
import { TaskList } from "../components/TaskList";
import { useClock } from "../hooks/useClock";
import { getWallpaperBlob } from "../services/wallpaper";
import "../styles/dashboard.css";

function DashboardHero({ clockSettings, profileName }) {
  const now = useClock();

  return (
    <div className="dashboard__hero">
      <Clock now={now} clockSettings={clockSettings} />
      <Greeting now={now} name={profileName} />
    </div>
  );
}

/**
 * Main New Tab dashboard view (Phase 4: Focus Mode toggle, animation, and blocklist).
 */
export function Dashboard({
  state,
  isHydrated = true,
  onSaveProfileName,
  onUpdateClockSettings,
  onApplyWallpaper,
  onResetWallpaper,
  onSaveFocus,
  onToggleFocusMode,
  onUpdateBlocklist,
  onClearBlocklist,
  onClearTasks,
  onResetAll,
  onAddQuickLink,
  onDeleteQuickLink,
  onAddTask,
  onToggleTask,
  onDeleteTask
}) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [wallpaperUrl, setWallpaperUrl] = useState("");
  const [transitionPhase, setTransitionPhase] = useState("idle");
  const settingsTriggerRef = useRef(null);
  const wasSettingsOpenRef = useRef(false);
  const prevFocusEnabledRef = useRef(null);

  const handleCloseSettings = useCallback(() => {
    setIsSettingsOpen(false);
  }, []);

  const assetId = state.wallpaper?.assetId ?? null;
  const focusEnabled = Boolean(state.focusMode?.enabled);

  useEffect(() => {
    let active = true;
    let currentObjectUrl = "";

    if (!assetId) {
      setWallpaperUrl("");
      return undefined;
    }

    getWallpaperBlob(assetId)
      .then((blob) => {
        if (!active) return;
        if (!blob) {
          setWallpaperUrl("");
          return;
        }
        currentObjectUrl = URL.createObjectURL(blob);
        setWallpaperUrl(currentObjectUrl);
      })
      .catch(() => {
        if (active) {
          setWallpaperUrl("");
        }
      });

    return () => {
      active = false;
      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl);
      }
    };
  }, [assetId]);

  useEffect(() => {
    if (wasSettingsOpenRef.current && !isSettingsOpen) {
      settingsTriggerRef.current?.focus();
    }
    wasSettingsOpenRef.current = isSettingsOpen;
  }, [isSettingsOpen]);

  // Trigger high-energy activation animation ONLY on an actual hydrated OFF -> ON toggle,
  // never on initial mount, hydration, or page refresh.
  useEffect(() => {
    if (!isHydrated) {
      return undefined;
    }

    if (prevFocusEnabledRef.current === null) {
      prevFocusEnabledRef.current = focusEnabled;
      return undefined;
    }

    const previous = prevFocusEnabledRef.current;
    prevFocusEnabledRef.current = focusEnabled;

    if (!previous && focusEnabled) {
      setTransitionPhase("activating");
      const timer = setTimeout(() => {
        setTransitionPhase("idle");
      }, 1150);
      return () => clearTimeout(timer);
    }

    if (previous && !focusEnabled) {
      setTransitionPhase("deactivating");
      const timer = setTimeout(() => {
        setTransitionPhase("idle");
      }, 480);
      return () => clearTimeout(timer);
    }

    return undefined;
  }, [focusEnabled, isHydrated]);

  const completedTasksCount = state.tasks.filter((task) => task.completed).length;

  return (
    <div
      className={`dashboard${focusEnabled ? " dashboard--focus-active" : ""}${
        isHydrated ? " dashboard--ready" : " dashboard--loading"
      }`}
    >
      <div className="dashboard__backdrop" aria-hidden="true" />
      {wallpaperUrl && (
        <img
          className="dashboard__wallpaper-img"
          src={wallpaperUrl}
          alt=""
          aria-hidden="true"
          onError={() => setWallpaperUrl("")}
        />
      )}
      <div className="dashboard__scrim" aria-hidden="true" />

      {transitionPhase !== "idle" && (
        <div
          className={`focus-fx focus-fx--${transitionPhase}`}
          aria-hidden="true"
        >
          <div className="focus-fx__aura" />
          <div className="focus-fx__ring" />
          <div className="focus-fx__sweep" />
        </div>
      )}

      <header className="dashboard__header">
        <span className="dashboard__brand">
          <span className="dashboard__brand-dot" aria-hidden="true" />
          FocusBoard
        </span>

        <div className="dashboard__header-actions">
          <FocusToggle
            enabled={focusEnabled}
            transitionPhase={transitionPhase}
            disabled={!isHydrated}
            onToggle={onToggleFocusMode}
          />

          <button
            ref={settingsTriggerRef}
            type="button"
            className="settings-trigger"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Open settings"
            title="Settings"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        </div>
      </header>

      <main className="dashboard__main">
        <DashboardHero
          clockSettings={state.clockSettings}
          profileName={state.profile.name}
        />

        <DailyFocus
          dailyFocus={state.dailyFocus}
          onSaveFocus={onSaveFocus}
        />
      </main>

      <div className="dashboard__dock">
        <TaskList
          tasks={state.tasks}
          onAddTask={onAddTask}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
        />
      </div>

      <QuickLinksDrawer
        links={state.quickLinks}
        onAddLink={onAddQuickLink}
        onDeleteLink={onDeleteQuickLink}
      />

      <footer className="dashboard__footer">
        <p className="dashboard__philosophy">
          There Is No Tomorrow. Make Today Count.
        </p>
      </footer>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={handleCloseSettings}
        profileName={state.profile.name}
        clockSettings={state.clockSettings}
        wallpaper={state.wallpaper}
        blocklist={state.blocklist}
        focusModeEnabled={focusEnabled}
        tasksCount={state.tasks.length}
        completedTasksCount={completedTasksCount}
        onSaveProfileName={onSaveProfileName}
        onUpdateClockSettings={onUpdateClockSettings}
        onApplyWallpaper={onApplyWallpaper}
        onResetWallpaper={onResetWallpaper}
        onToggleFocusMode={onToggleFocusMode}
        onUpdateBlocklist={onUpdateBlocklist}
        onClearBlocklist={onClearBlocklist}
        onClearTasks={onClearTasks}
        onResetAll={onResetAll}
      />
    </div>
  );
}
