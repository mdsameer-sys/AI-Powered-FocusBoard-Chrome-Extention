import { updateStateSection } from "./storage";

/**
 * Formats a Date into "YYYY-MM-DD" using the device's local calendar timezone.
 * Never uses UTC-based ISO slicing or a rolling 24-hour timer.
 * @param {Date} [date]
 * @returns {string}
 */
export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Checks whether a saved daily focus applies to the given local calendar date.
 * @param {{ text?: string, localDate?: string } | null | undefined} dailyFocus
 * @param {string} [todayDate]
 * @returns {boolean}
 */
export function isFocusValidForDate(
  dailyFocus,
  todayDate = getLocalDateString()
) {
  if (!dailyFocus || typeof dailyFocus !== "object") {
    return false;
  }
  return (
    typeof dailyFocus.text === "string" &&
    dailyFocus.text.trim().length > 0 &&
    dailyFocus.localDate === todayDate
  );
}

/**
 * Validates and creates a normalized dailyFocus entry for the local calendar date.
 * @param {string} rawText
 * @param {Date} [date]
 * @returns {{ text: string, localDate: string }}
 */
export function buildDailyFocusEntry(rawText, date = new Date()) {
  const trimmed = typeof rawText === "string" ? rawText.trim() : "";
  if (!trimmed) {
    throw new Error("Please enter a main focus for today.");
  }

  return {
    text: trimmed,
    localDate: getLocalDateString(date)
  };
}

/**
 * Persists today's main focus to storage for the current local calendar date.
 * @param {string} rawText
 * @param {Date} [date]
 */
export async function saveDailyFocus(rawText, date = new Date()) {
  const entry = buildDailyFocusEntry(rawText, date);
  return updateStateSection("dailyFocus", entry);
}
