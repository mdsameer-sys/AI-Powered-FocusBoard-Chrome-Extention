import { useCallback, useEffect, useState } from "react";
import { useTasks } from "./hooks/useTasks";
import { Dashboard } from "./pages/Dashboard";
import { saveDailyFocus } from "./services/focus";
import {
  DEFAULT_STATE,
  loadDashboardState,
  resetAllDashboardState,
  subscribeToStorageChanges,
  updateStateSection
} from "./services/storage";
import { deleteWallpaperBlob } from "./services/wallpaper";

/**
 * Root application shell responsible for hydrating and updating persisted state.
 */
export function App() {
  const [state, setState] = useState(DEFAULT_STATE);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    loadDashboardState().then((loaded) => {
      if (active) {
        setState(loaded);
        setIsHydrated(true);
      }
    });

    const unsubscribe = subscribeToStorageChanges((nextState) => {
      if (active) {
        setState(nextState);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const notifyWorkerReconcile = useCallback(() => {
    if (
      typeof globalThis.chrome !== "undefined" &&
      typeof globalThis.chrome.runtime?.sendMessage === "function"
    ) {
      Promise.resolve(
        globalThis.chrome.runtime.sendMessage({
          type: "FOCUSBOARD_RECONCILE_RULES"
        })
      ).catch(() => {
        // Storage listener in background.js still reconciles if worker is restarting.
      });
    }
  }, []);

  const handleSaveProfileName = useCallback(async (name) => {
    const next = await updateStateSection("profile", { name });
    setState(next);
  }, []);

  const handleUpdateClockSettings = useCallback(async (patch) => {
    const latest = await loadDashboardState();
    const next = await updateStateSection("clockSettings", {
      ...latest.clockSettings,
      ...patch
    });
    setState(next);
  }, []);

  const handleApplyWallpaper = useCallback(async (wallpaperMeta) => {
    const next = await updateStateSection("wallpaper", wallpaperMeta);
    setState(next);
  }, []);

  const handleResetWallpaper = useCallback(async () => {
    const latest = await loadDashboardState();
    const previousAssetId = latest.wallpaper?.assetId ?? null;
    const next = await updateStateSection("wallpaper", { assetId: null });
    setState(next);
    if (previousAssetId) {
      deleteWallpaperBlob(previousAssetId).catch(() => {
        // Non-fatal cleanup error
      });
    }
  }, []);

  const handleSaveFocus = useCallback(async (text) => {
    const next = await saveDailyFocus(text);
    setState(next);
  }, []);

  const handleToggleFocusMode = useCallback(
    async (enabled) => {
      const next = await updateStateSection("focusMode", {
        enabled: Boolean(enabled)
      });
      setState(next);
      notifyWorkerReconcile();
    },
    [notifyWorkerReconcile]
  );

  const handleUpdateBlocklist = useCallback(
    async (blocklist) => {
      const next = await updateStateSection("blocklist", blocklist);
      setState(next);
      notifyWorkerReconcile();
    },
    [notifyWorkerReconcile]
  );

  const handleClearBlocklist = useCallback(async () => {
    const next = await updateStateSection("blocklist", []);
    setState(next);
    notifyWorkerReconcile();
  }, [notifyWorkerReconcile]);

  const handleClearTasks = useCallback(async (mode = "completed") => {
    const latest = await loadDashboardState();
    const nextTasks =
      mode === "all"
        ? []
        : latest.tasks.filter((task) => !task.completed);
    const next = await updateStateSection("tasks", nextTasks);
    setState(next);
  }, []);

  const handleResetAll = useCallback(async () => {
    const latest = await loadDashboardState();
    const previousAssetId = latest.wallpaper?.assetId ?? null;
    const next = await resetAllDashboardState();
    setState(next);
    notifyWorkerReconcile();
    if (previousAssetId) {
      deleteWallpaperBlob(previousAssetId).catch(() => {
        // Non-fatal cleanup error
      });
    }
  }, [notifyWorkerReconcile]);

  const handleAddQuickLink = useCallback(async (newLink) => {
    const latest = await loadDashboardState();
    const next = await updateStateSection("quickLinks", [
      ...latest.quickLinks,
      newLink
    ]);
    setState(next);
  }, []);

  const handleDeleteQuickLink = useCallback(async (id) => {
    const latest = await loadDashboardState();
    const next = await updateStateSection(
      "quickLinks",
      latest.quickLinks.filter((item) => item.id !== id)
    );
    setState(next);
  }, []);

  const { addTask, toggleTask, deleteTask } = useTasks(state.tasks, setState);

  return (
    <Dashboard
      state={state}
      isHydrated={isHydrated}
      onSaveProfileName={handleSaveProfileName}
      onUpdateClockSettings={handleUpdateClockSettings}
      onApplyWallpaper={handleApplyWallpaper}
      onResetWallpaper={handleResetWallpaper}
      onSaveFocus={handleSaveFocus}
      onToggleFocusMode={handleToggleFocusMode}
      onUpdateBlocklist={handleUpdateBlocklist}
      onClearBlocklist={handleClearBlocklist}
      onClearTasks={handleClearTasks}
      onResetAll={handleResetAll}
      onAddQuickLink={handleAddQuickLink}
      onDeleteQuickLink={handleDeleteQuickLink}
      onAddTask={addTask}
      onToggleTask={toggleTask}
      onDeleteTask={deleteTask}
    />
  );
}

export default App;
