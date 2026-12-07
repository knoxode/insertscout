const LOCALE = "en-GB";

/** Grouped integer/float for counts and table totals. */
export function formatCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(LOCALE).format(value);
}

/** Formats a 0–1 fraction as a percentage. */
export function formatPercent(
  fraction: number | null | undefined,
  options: { decimals?: number; empty?: string } = {},
): string {
  const empty = options.empty ?? "—";
  if (fraction == null || !Number.isFinite(fraction)) return empty;

  const decimals = options.decimals ?? 1;
  return `${(fraction * 100).toFixed(decimals)}%`;
}

/** Millisecond latency for health cards, for example `12 ms`. */
export function formatLatency(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return "—";
  return `${Math.round(ms)} ms`;
}
