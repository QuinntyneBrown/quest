const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * When a ride started, as the history says it, in the device's own time: "Today, 07:08",
 * "Yesterday, 07:08", "Mon, 18:55" for the six days before today, then "Tue 8 Apr, 07:12", with
 * the year when it is not this one.
 */
export function formatRideDate(startedAt: number, now: number): string {
  const started = new Date(startedAt);
  const today = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(started.getHours())}:${pad(started.getMinutes())}`;
  // Whole calendar days, counted in UTC from each date's own day so no clock change skews it.
  const dayNumber = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const daysAgo = dayNumber(today) - dayNumber(started);
  if (daysAgo === 0) return `Today, ${time}`;
  if (daysAgo === 1) return `Yesterday, ${time}`;
  const day = DAYS[started.getDay()];
  if (daysAgo > 1 && daysAgo < 7) return `${day}, ${time}`;
  const year = started.getFullYear() === today.getFullYear() ? '' : ` ${started.getFullYear()}`;
  return `${day} ${started.getDate()} ${MONTHS[started.getMonth()]}${year}, ${time}`;
}

/** The day a ride was ridden, in full: "Sat 3 May 2025". */
export function formatRideDay(startedAt: number): string {
  const started = new Date(startedAt);
  return `${DAYS[started.getDay()]} ${started.getDate()} ${MONTHS[started.getMonth()]} ${started.getFullYear()}`;
}

/** The day a ride was ridden, in short: "8 Apr", with the year when it is not this one. */
export function formatRideShortDay(startedAt: number, now: number): string {
  const started = new Date(startedAt);
  const year =
    started.getFullYear() === new Date(now).getFullYear() ? '' : ` ${started.getFullYear()}`;
  return `${started.getDate()} ${MONTHS[started.getMonth()]}${year}`;
}
