import { useId, useState } from "react";

/**
 * Lightweight persistent task list docked cleanly as a floating glass card.
 */
export function TaskList({ tasks, onAddTask, onToggleTask, onDeleteTask }) {
  const inputId = useId();
  const [titleInput, setTitleInput] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const completedCount = tasks.filter((task) => task.completed).length;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = titleInput.trim();
    if (!trimmed) {
      setError("Please enter a task first.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      await onAddTask(trimmed);
      setTitleInput("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to add task right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <aside className="task-panel" aria-label="Task list">
      <div className="task-panel__header">
        <div className="task-panel__title-group">
          <span className="task-panel__dot" aria-hidden="true" />
          <h2 className="task-panel__title">Tasks</h2>
        </div>
        <span className="task-panel__count">
          {tasks.length > 0 ? `${completedCount}/${tasks.length} done` : "Empty"}
        </span>
      </div>

      {tasks.length === 0 ? (
        <p className="task-panel__empty">
          No tasks yet. Add one below to stay on track.
        </p>
      ) : (
        <ul className="task-panel__list">
          {tasks.map((task) => (
            <li
              key={task.id}
              className={`task-item${task.completed ? " task-item--completed" : ""}`}
            >
              <label className="task-item__label">
                <input
                  type="checkbox"
                  className="task-item__checkbox"
                  checked={Boolean(task.completed)}
                  onChange={() => onToggleTask(task.id)}
                  aria-label={`Mark "${task.title}" as ${
                    task.completed ? "incomplete" : "complete"
                  }`}
                />
                <span className="task-item__check-box" aria-hidden="true">
                  {task.completed && (
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </span>
                <span className="task-item__title">{task.title}</span>
              </label>

              <button
                type="button"
                className="task-item__delete"
                onClick={() => onDeleteTask(task.id)}
                aria-label={`Delete task "${task.title}"`}
                title="Delete task"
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

      <form className="task-panel__form" onSubmit={handleSubmit} noValidate>
        <label htmlFor={inputId} className="sr-only">
          Add a new task
        </label>
        <input
          id={inputId}
          type="text"
          className="task-panel__input"
          value={titleInput}
          onChange={(e) => {
            setTitleInput(e.target.value);
            if (error) setError("");
          }}
          placeholder="Add a task..."
          maxLength={140}
          autoComplete="off"
        />
        <button
          type="submit"
          className="icon-circle-btn icon-circle-btn--sm"
          disabled={isSubmitting}
          aria-label="Add task"
          title="Add task"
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
      </form>

      {error && (
        <p className="dashboard-feedback dashboard-feedback--error" role="alert">
          {error}
        </p>
      )}
    </aside>
  );
}
