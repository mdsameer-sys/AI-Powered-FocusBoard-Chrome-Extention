/**
 * Formats local time according to `clockSettings`.
 * @param {Date} date
 * @param {{ format?: "12-hour" | "24-hour", showSeconds?: boolean }} settings
 * @returns {string}
 */
export function formatTime(date, settings = {}) {
  const is24Hour = settings.format === "24-hour";
  const showSeconds = Boolean(settings.showSeconds);

  return new Intl.DateTimeFormat(undefined, {
    hour: is24Hour ? "2-digit" : "numeric",
    minute: "2-digit",
    ...(showSeconds ? { second: "2-digit" } : {}),
    hour12: !is24Hour
  }).format(date);
}

/**
 * Formats local calendar date cleanly for the dashboard header.
 * @param {Date} date
 * @returns {string}
 */
export function formatDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

/**
 * Displays the live local clock and optional current date.
 */
export function Clock({ now, clockSettings }) {
  const timeLabel = formatTime(now, clockSettings);
  const showDate = clockSettings?.showDate !== false;
  const dateLabel = showDate ? formatDate(now) : "";

  return (
    <section className="clock" aria-label="Current local time and date">
      <time className="clock__time" dateTime={now.toISOString()}>
        {timeLabel}
      </time>
      {showDate && <p className="clock__date">{dateLabel}</p>}
    </section>
  );
}
