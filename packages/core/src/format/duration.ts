type DateInput = Date | string | number;

/**
 * Whole seconds between two instants, or null when the end is unknown.
 * Clamps to zero so clock skew never produces a negative duration.
 */
export function durationSecondsBetween(
  start: DateInput,
  end: DateInput | null | undefined,
): number | null {
  if (end == null) return null;

  const startMs = toMillis(start);
  const endMs = toMillis(end);

  if (startMs == null || endMs == null) return null;

  return Math.max(0, Math.round((endMs - startMs) / 1000));
}

/**
 * Human-readable duration: `45s`, `3m 12s`, `2h 5m`, `1d 4h`.
 */
export function formatDuration(
  seconds: number | null | undefined,
  options: { empty?: string } = {},
): string {
  const empty = options.empty ?? "—";

  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) {
    return empty;
  }

  const total = Math.round(seconds);

  if (total < 60) return `${total}s`;

  const minutes = Math.floor(total / 60);
  const secs = total % 60;

  if (minutes < 60) return `${minutes}m ${secs}s`;

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours < 24) return `${hours}h ${mins}m`;

  const days = Math.floor(hours / 24);
  const hrs = hours % 24;

  return `${days}d ${hrs}h`;
}

function toMillis(value: DateInput): number | null {
  const date = value instanceof Date ? value : new Date(value);
  const ms = date.getTime();
  return Number.isNaN(ms) ? null : ms;
}
