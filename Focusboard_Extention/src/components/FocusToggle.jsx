/**
 * Focus Mode switch and clear active/inactive status badge in the dashboard header.
 * Updates persisted storage immediately on click, independent of animation state.
 */
export function FocusToggle({
  enabled,
  transitionPhase,
  disabled,
  onToggle
}) {
  const statusClass = enabled ? " focus-toggle--active" : "";
  const animClass =
    transitionPhase === "activating"
      ? " focus-toggle--activating"
      : transitionPhase === "deactivating"
        ? " focus-toggle--deactivating"
        : "";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={
        enabled
          ? "Focus Mode Active. Click to turn Focus Mode off."
          : "Focus Mode Off. Click to activate Focus Mode."
      }
      className={`focus-toggle${statusClass}${animClass}`}
      onClick={() => onToggle(!enabled)}
      disabled={disabled}
    >
      <span className="focus-toggle__indicator" aria-hidden="true" />
      <span className="focus-toggle__label">
        {enabled ? "FOCUS MODE ACTIVE" : "Focus Mode · OFF"}
      </span>
      <span className="focus-toggle__track" aria-hidden="true">
        <span className="focus-toggle__thumb" />
      </span>
    </button>
  );
}
