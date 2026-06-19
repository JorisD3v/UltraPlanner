const MINUTES_PER_DAY = 24 * 60;

/** Parse "HH:mm" into minutes since midnight. Returns 0 on malformed input. */
export function parseHHmm(value: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return 0;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return 0;
  return hours * 60 + minutes;
}

export interface ClockTime {
  /** "HH:mm" */
  label: string;
  /** Number of whole days past the start day (e.g. 1 for "next day"). */
  dayOffset: number;
}

/**
 * Convert an offset (minutes since start) into a wall-clock time.
 *
 * The offset is truncated to whole minutes (not rounded) so that the displayed
 * timeline reproduces the canonical example exactly.
 */
export function toClockTime(startTimeHHmm: string, offsetMinutes: number): ClockTime {
  const absolute = parseHHmm(startTimeHHmm) + Math.floor(offsetMinutes);
  const dayOffset = Math.floor(absolute / MINUTES_PER_DAY);
  const minuteOfDay = ((absolute % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  const label = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return { label, dayOffset };
}

/** Format a duration in minutes as "Xu YYm" (e.g. "3u 34m"). */
export function formatDuration(totalMinutes: number): string {
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}u ${String(minutes).padStart(2, '0')}m`;
}
