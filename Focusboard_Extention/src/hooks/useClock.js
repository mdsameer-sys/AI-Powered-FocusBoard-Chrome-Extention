import { useEffect, useState } from "react";

/**
 * Provides a live-updating `Date` instance synced to the local second.
 * Updates smoothly without requiring a page refresh and syncs immediately when a tab regains focus.
 * @returns {Date}
 */
export function useClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let intervalId = null;

    const tick = () => {
      setNow(new Date());
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };

    // Align initial tick to the next whole second to prevent drift.
    const msUntilNextSecond = 1000 - (Date.now() % 1000);
    const timeoutId = setTimeout(() => {
      tick();
      intervalId = setInterval(tick, 1000);
    }, msUntilNextSecond);

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", tick);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId !== null) {
        clearInterval(intervalId);
      }
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", tick);
    };
  }, []);

  return now;
}
