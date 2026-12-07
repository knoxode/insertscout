const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB", "PB"] as const;

export type ByteUnit = (typeof BYTE_UNITS)[number];

type FormatBytesOptions = {
  /** Digits after the decimal point for KB and above. Defaults to 2. */
  decimals?: number;
  /** Force a unit instead of choosing the largest sensible one. */
  unit?: ByteUnit | "auto";
  /** Returned for null/negative/non-finite input. Defaults to an em dash. */
  empty?: string;
};

/**
 * Formats a byte count as a human-readable size, for example `1.24 MB`.
 *
 * This is the single formatter for sizes in the UI and in validation
 * messages. Keep unit selection and rounding here rather than in callers.
 */
export function formatBytes(
  bytes: number | null | undefined,
  options: FormatBytesOptions = {},
): string {
  const empty = options.empty ?? "—";

  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) {
    return empty;
  }

  const decimals = options.decimals ?? 2;
  const requestedUnit = options.unit ?? "auto";

  if (requestedUnit !== "auto") {
    const index = BYTE_UNITS.indexOf(requestedUnit);
    return `${round(bytes / 1024 ** index, decimals)} ${requestedUnit}`;
  }

  let value = bytes;
  let index = 0;

  while (value >= 1024 && index < BYTE_UNITS.length - 1) {
    value /= 1024;
    index += 1;
  }

  const unit = BYTE_UNITS[index] ?? "B";
  // Whole bytes should not show a decimal point.
  const rounded = index === 0 ? Math.round(value) : round(value, decimals);

  return `${rounded} ${unit}`;
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
