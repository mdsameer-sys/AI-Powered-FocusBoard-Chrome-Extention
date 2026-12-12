import { useCallback, useState } from "react";
import { loadDashboardState, updateStateSection } from "../services/storage";

/**
 * Validates and constructs a new task object.
 * @param {string} rawTitle
 * @returns {{ id: string, title: string, completed: boolean, createdAt: number }}
 */
export function createTaskItem(rawTitle) {
  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  if (!title) {
    throw new Error("Please enter a task title.");
  }

  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `task-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  return {
    id,
    title,
    completed: false,
    createdAt: Date.now()
  };
}

/**
 * Toggles completion state of the matching task without mutating input array.
 * @param {Array<{ id: string, title: string, completed: boolean, createdAt: number }>} tasks
 * @param {string} id
 */
export function toggleTaskInList(tasks, id) {
  return tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
}

/**
 * Removes the matching task without mutating input array.
 * @param {Array<{ id: string, title: string, completed: boolean, createdAt: number }>} tasks
 * @param {string} id
 */
export function deleteTaskFromList(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

/**
 * Persistent task list CRUD hook backed by `chrome.storage.local`.
 * @param {Array} tasks
 * @param {(nextState: object) => void} onStateUpdated
 */
export function useTasks(tasks, onStateUpdated) {
  const [isUpdating, setIsUpdating] = useState(false);

  const mutateTasks = useCallback(
    async (transform) => {
      setIsUpdating(true);
      try {
        const latest = await loadDashboardState();
        const nextTasks = transform(latest.tasks);
        const nextState = await updateStateSection("tasks", nextTasks);
        onStateUpdated(nextState);
      } finally {
        setIsUpdating(false);
      }
    },
    [onStateUpdated]
  );

  const addTask = useCallback(
    async (rawTitle) => {
      const newTask = createTaskItem(rawTitle);
      await mutateTasks((current) => [...current, newTask]);
      return newTask;
    },
    [mutateTasks]
  );

  const toggleTask = useCallback(
    async (id) => {
      await mutateTasks((current) => toggleTaskInList(current, id));
    },
    [mutateTasks]
  );

  const deleteTask = useCallback(
    async (id) => {
      await mutateTasks((current) => deleteTaskFromList(current, id));
    },
    [mutateTasks]
  );

  return {
    tasks,
    isUpdating,
    addTask,
    toggleTask,
    deleteTask
  };
}
