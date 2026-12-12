import { DEFAULT_STATE } from "../services/storage";

/**
 * Returns the PRD-specified greeting phrase for a given local hour (0-23):
 * - 05:00 - 11:59: Good morning
 * - 12:00 - 16:59: Good afternoon
 * - 17:00 - 20:59: Good evening
 * - 21:00 - 04:59: Welcome back
 * @param {number} hour
 * @returns {string}
 */
export function getTimeGreeting(hour) {
  if (hour >= 5 && hour < 12) {
    return "Good morning";
  }
  if (hour >= 12 && hour < 17) {
    return "Good afternoon";
  }
  if (hour >= 17 && hour < 21) {
    return "Good evening";
  }
  return "Welcome back";
}

/**
 * Displays the personalized time-based greeting using the saved profile name.
 */
export function Greeting({ now, name }) {
  const phrase = getTimeGreeting(now.getHours());
  const displayName =
    typeof name === "string" && name.trim()
      ? name.trim()
      : DEFAULT_STATE.profile.name;

  return (
    <h1 className="greeting">
      {phrase}, {displayName}
    </h1>
  );
}
