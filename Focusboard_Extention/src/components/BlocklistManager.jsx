import { useId, useState } from "react";
import {
  createBlocklistEntry,
  DEFAULT_SUGGESTIONS,
  isDuplicateDomain,
  normalizeDomainInput
} from "../services/blocking";

/**
 * Editable website blocklist manager with domain validation, duplicate checks,
 * per-entry enable/disable, and default suggestions.
 */
export function BlocklistManager({
  blocklist,
  focusModeEnabled,
  onUpdateBlocklist
}) {
  const addInputId = useId();
  const [domainInput, setDomainInput] = useState("");
  const [addError, setAddError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [editError, setEditError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const existingDomains = new Set(blocklist.map((entry) => entry.domain));
  const missingSuggestions = DEFAULT_SUGGESTIONS.filter(
    (item) => !existingDomains.has(item.domain)
  );

  const handleAddSubmit = async (event) => {
    event.preventDefault();
    setAddError("");

    let newEntry;
    try {
      newEntry = createBlocklistEntry(domainInput, blocklist);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Invalid domain.");
      return;
    }

    setIsSaving(true);
    try {
      await onUpdateBlocklist([...blocklist, newEntry]);
      setDomainInput("");
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Failed to save blocklist entry."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEntry = async (id) => {
    setAddError("");
    const next = blocklist.map((entry) =>
      entry.id === id ? { ...entry, enabled: !entry.enabled } : entry
    );
    try {
      await onUpdateBlocklist(next);
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Failed to update entry."
      );
    }
  };

  const handleRemoveEntry = async (id) => {
    setAddError("");
    if (editingId === id) {
      setEditingId(null);
      setEditValue("");
      setEditError("");
    }
    const next = blocklist.filter((entry) => entry.id !== id);
    try {
      await onUpdateBlocklist(next);
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Failed to remove entry."
      );
    }
  };

  const handleStartEdit = (entry) => {
    setEditingId(entry.id);
    setEditValue(entry.domain);
    setEditError("");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValue("");
    setEditError("");
  };

  const handleSaveEdit = async (entryId) => {
    const check = normalizeDomainInput(editValue);
    if (!check.valid) {
      setEditError(check.error || "Invalid domain.");
      return;
    }

    if (isDuplicateDomain(blocklist, check.domain, entryId)) {
      setEditError(`"${check.domain}" is already in your blocklist.`);
      return;
    }

    setIsSaving(true);
    setEditError("");
    try {
      const next = blocklist.map((entry) =>
        entry.id === entryId ? { ...entry, domain: check.domain } : entry
      );
      await onUpdateBlocklist(next);
      handleCancelEdit();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to update domain."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSuggestion = async (domain) => {
    setAddError("");
    try {
      const newEntry = createBlocklistEntry(domain, blocklist);
      setIsSaving(true);
      await onUpdateBlocklist([...blocklist, newEntry]);
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Could not add suggestion."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddAllSuggestions = async () => {
    if (missingSuggestions.length === 0) return;
    setAddError("");
    setIsSaving(true);

    try {
      const additions = [];
      let working = [...blocklist];
      for (const item of missingSuggestions) {
        const entry = createBlocklistEntry(item.domain, working);
        additions.push(entry);
        working.push(entry);
      }
      await onUpdateBlocklist([...blocklist, ...additions]);
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Could not add suggestions."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="settings-section" aria-labelledby="blocklist-settings-heading">
      <div className="blocklist-header">
        <h3 id="blocklist-settings-heading" className="settings-section__title">
          Website Blocklist
        </h3>
        <span
          className={`blocklist-status${
            focusModeEnabled ? " blocklist-status--active" : ""
          }`}
        >
          {focusModeEnabled ? "Focus Mode ON" : "Focus Mode OFF"}
        </span>
      </div>

      <p className="settings-section__hint">
        Add domains or URLs (for example, <code>instagram.com</code> or{" "}
        <code>https://www.reddit.com/r/example</code>). Subdomains are blocked
        automatically only while Focus Mode is ON.
      </p>

      <form className="settings-field" onSubmit={handleAddSubmit} noValidate>
        <label htmlFor={addInputId} className="settings-field__label">
          Add Website
        </label>
        <div className="settings-row">
          <input
            id={addInputId}
            type="text"
            className="settings-input"
            value={domainInput}
            onChange={(e) => {
              setDomainInput(e.target.value);
              if (addError) setAddError("");
            }}
            placeholder="e.g. youtube.com"
            autoComplete="off"
          />
          <button
            type="submit"
            className="settings-btn settings-btn--primary"
            disabled={isSaving}
          >
            Add Site
          </button>
        </div>
        {addError && (
          <p className="settings-feedback settings-feedback--error" role="alert">
            {addError}
          </p>
        )}
      </form>

      <div className="blocklist-suggestions">
        <div className="blocklist-suggestions__header">
          <span className="settings-field__label">Suggested Sites</span>
          <button
            type="button"
            className="settings-btn settings-btn--sm"
            onClick={handleAddAllSuggestions}
            disabled={isSaving || missingSuggestions.length === 0}
          >
            {missingSuggestions.length === 0
              ? "All Suggestions Added"
              : "Add All Suggestions"}
          </button>
        </div>

        <div className="blocklist-chips">
          {DEFAULT_SUGGESTIONS.map((item) => {
            const added = existingDomains.has(item.domain);
            return (
              <button
                key={item.domain}
                type="button"
                className={`blocklist-chip${added ? " blocklist-chip--added" : ""}`}
                onClick={() => handleAddSuggestion(item.domain)}
                disabled={added || isSaving}
                aria-label={
                  added
                    ? `${item.label} already added`
                    : `Add ${item.label} (${item.domain}) to blocklist`
                }
              >
                <span>{added ? "✓" : "+"}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="blocklist-entries">
        <span className="settings-field__label">
          Blocked Sites ({blocklist.length})
        </span>

        {blocklist.length === 0 ? (
          <p className="settings-section__hint">
            No websites in your blocklist yet. Add one above or pick from
            suggestions.
          </p>
        ) : (
          <ul className="blocklist-list">
            {blocklist.map((entry) => {
              const isEditing = editingId === entry.id;
              return (
                <li
                  key={entry.id}
                  className={`blocklist-row${
                    !entry.enabled ? " blocklist-row--disabled" : ""
                  }`}
                >
                  {isEditing ? (
                    <div className="blocklist-row__edit">
                      <input
                        type="text"
                        className="settings-input settings-input--compact"
                        value={editValue}
                        onChange={(e) => {
                          setEditValue(e.target.value);
                          if (editError) setEditError("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSaveEdit(entry.id);
                          } else if (e.key === "Escape") {
                            e.stopPropagation();
                            handleCancelEdit();
                          }
                        }}
                        aria-label={`Edit domain ${entry.domain}`}
                      />
                      <button
                        type="button"
                        className="settings-btn settings-btn--primary settings-btn--sm"
                        onClick={() => handleSaveEdit(entry.id)}
                        disabled={isSaving}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="settings-btn settings-btn--sm"
                        onClick={handleCancelEdit}
                        disabled={isSaving}
                      >
                        Cancel
                      </button>
                      {editError && (
                        <p
                          className="settings-feedback settings-feedback--error blocklist-row__error"
                          role="alert"
                        >
                          {editError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <label className="blocklist-row__toggle">
                        <input
                          type="checkbox"
                          checked={Boolean(entry.enabled)}
                          onChange={() => handleToggleEntry(entry.id)}
                          aria-label={`Enable blocking for ${entry.domain}`}
                        />
                        <span className="blocklist-row__domain">
                          {entry.domain}
                        </span>
                      </label>

                      <div className="blocklist-row__actions">
                        <button
                          type="button"
                          className="settings-btn settings-btn--sm"
                          onClick={() => handleStartEdit(entry)}
                          aria-label={`Edit ${entry.domain}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="settings-btn settings-btn--danger settings-btn--sm"
                          onClick={() => handleRemoveEntry(entry.id)}
                          aria-label={`Remove ${entry.domain}`}
                        >
                          Remove
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
