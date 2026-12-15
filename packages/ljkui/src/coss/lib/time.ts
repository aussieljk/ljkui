/**
 * One way to write times and durations: a time is `3:27pm`, a time with its date
 * `12 Dec, 3:27pm`, a duration `15h 27m`, `12m`, `1m 5s` or `45s`, and a time before now `5m ago`.
 *
 * Without a `timeZone`, the zone of the machine is used. Give one when the server renders the
 * text too, or the two can differ.
 */
type Time = number | Date;

export interface TimeOptions {
  /** An IANA zone, for example `Australia/Perth`. */
  timeZone?: string;
}

const LOCALE = 'en-AU';
const formats = new Map<string, Intl.DateTimeFormat>();

function format(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify(options);
  let found = formats.get(key);
  if (!found) {
    found = new Intl.DateTimeFormat(LOCALE, options);
    formats.set(key, found);
  }
  return found;
}

/** `3:27pm` */
export function formatClock(time: Time, { timeZone }: TimeOptions = {}): string {
  const parts = format({ timeZone, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(time);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((one) => one.type === type)?.value ?? '';
  return `${part('hour')}:${part('minute')}${part('dayPeriod')
    .toLowerCase()
    .replace(/[^a-z]/g, '')}`;
}

/** `12 Dec`, and with `year` `12 Dec 2026`. */
export function formatDay(time: Time, { timeZone, year = false }: TimeOptions & { year?: boolean } = {}): string {
  return format({ timeZone, day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }).format(time);
}

/** `12 Dec, 3:27pm`, and with `year` `12 Dec 2026, 3:27pm`. */
export function formatDateTime(time: Time, options: TimeOptions & { year?: boolean } = {}): string {
  return `${formatDay(time, options)}, ${formatClock(time, options)}`;
}

/** `45s`, `1m 5s`, `12m`, `2h`, `15h 27m`. From an hour it has no seconds. */
export function formatDuration(ms: number): string {
  // The whole is rounded first and then split, so no part gets to 60.
  const seconds = Math.round(Math.max(0, ms) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return seconds % 60 === 0 ? `${minutes}m` : `${minutes}m ${seconds % 60}s`;
  return minutes % 60 === 0 ? `${Math.floor(minutes / 60)}h` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** `now`, `5m ago`, `3h ago`, `2d ago`. A time after now is `now`. */
export function formatAgo(time: Time, now: Time = Date.now()): string {
  const minutes = Math.floor((Number(now) - Number(time)) / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}
