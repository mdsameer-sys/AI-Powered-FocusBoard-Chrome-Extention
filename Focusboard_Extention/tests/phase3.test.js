import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTaskItem,
  deleteTaskFromList,
  toggleTaskInList
} from "../src/hooks/useTasks";
import {
  buildDailyFocusEntry,
  getLocalDateString,
  isFocusValidForDate,
  saveDailyFocus
} from "../src/services/focus";
import { loadDashboardState, updateStateSection } from "../src/services/storage";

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

describe("Phase 3 — Daily Focus & Local Calendar Date", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("formats YYYY-MM-DD in local calendar time", () => {
    const localLateNight = new Date(2026, 11, 5, 23, 59, 59);
    const localEarlyMorning = new Date(2026, 0, 2, 0, 5, 0);

    expect(getLocalDateString(localLateNight)).toBe("2026-12-05");
    expect(getLocalDateString(localEarlyMorning)).toBe("2026-01-02");
  });

  it("validates focus only for the matching local calendar date", () => {
    expect(
      isFocusValidForDate(
        { text: "Finish Phase 3", localDate: "2026-12-05" },
        "2026-12-05"
      )
    ).toBe(true);

    // Date rollover: yesterday's focus is no longer valid today
    expect(
      isFocusValidForDate(
        { text: "Yesterday goal", localDate: "2026-12-04" },
        "2026-12-05"
      )
    ).toBe(false);

    expect(
      isFocusValidForDate({ text: "   ", localDate: "2026-12-05" }, "2026-12-05")
    ).toBe(false);
  });

  it("rejects blank focus and persists trimmed focus with localDate", async () => {
    expect(() => buildDailyFocusEntry("   ")).toThrow(/main focus/i);

    await updateStateSection("tasks", [
      { id: "t1", title: "Keep unfinished task", completed: false, createdAt: 1 }
    ]);

    const date = new Date(2026, 11, 5, 16, 0, 0);
    const updated = await saveDailyFocus("  Deep work on extension  ", date);

    expect(updated.dailyFocus).toEqual({
      text: "Deep work on extension",
      localDate: "2026-12-05"
    });
    expect(updated.tasks).toHaveLength(1);
    expect(updated.tasks[0].title).toBe("Keep unfinished task");
  });
});

describe("Phase 3 — Task Manager CRUD", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates tasks with unique IDs and rejects empty/whitespace titles", () => {
    expect(() => createTaskItem("")).toThrow(/task title/i);
    expect(() => createTaskItem("   \t ")).toThrow(/task title/i);

    const a = createTaskItem("  Write tests  ");
    const b = createTaskItem("Build bundle");

    expect(a.title).toBe("Write tests");
    expect(a.completed).toBe(false);
    expect(typeof a.createdAt).toBe("number");
    expect(a.id).toBeTruthy();
    expect(a.id).not.toBe(b.id);
  });

  it("toggles completion and deletes tasks without mutating original list", () => {
    const t1 = createTaskItem("First");
    const t2 = createTaskItem("Second");
    const initial = [t1, t2];

    const completed = toggleTaskInList(initial, t1.id);
    expect(completed[0].completed).toBe(true);
    expect(initial[0].completed).toBe(false);

    const reopened = toggleTaskInList(completed, t1.id);
    expect(reopened[0].completed).toBe(false);

    const afterDelete = deleteTaskFromList(reopened, t1.id);
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].id).toBe(t2.id);
  });

  it("preserves unfinished tasks when a new local calendar date begins", async () => {
    const task = createTaskItem("Unfinished work");
    await updateStateSection("tasks", [task]);
    await saveDailyFocus("Yesterday focus", new Date(2026, 11, 4, 22, 0, 0));

    const reloaded = await loadDashboardState();
    expect(isFocusValidForDate(reloaded.dailyFocus, "2026-12-05")).toBe(false);
    expect(reloaded.tasks).toHaveLength(1);
    expect(reloaded.tasks[0].title).toBe("Unfinished work");
    expect(reloaded.tasks[0].completed).toBe(false);
  });
});
