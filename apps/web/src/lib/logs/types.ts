export type LogSource = "loki" | "file" | "none";

export type LogEntry = {
  id: string;
  /** ISO timestamp. */
  time: string;
  level: string;
  service: string;
  message: string;
  fields: Record<string, unknown>;
};

export type LogQuery = {
  /** Empty means "all services". */
  services: string[];
  /** Empty means "all levels". */
  levels: string[];
  text: string;
  /** `1h`, `6h`, `24h` or `7d`. */
  range: string;
  limit: number;
};

export type LogResult = {
  entries: LogEntry[];
  source: LogSource;
  /** Human-readable explanation when the source is missing or failed. */
  notice?: string;
};

export const LOG_RANGES = ["1h", "6h", "24h", "7d"] as const;
export type LogRange = (typeof LOG_RANGES)[number];

/** Levels that can be selected in the filter. */
export const LOG_LEVELS = [
  "trace",
  "debug",
  "info",
  "warn",
  "error",
  "fatal",
] as const;

export const LOG_SERVICES = ["web", "worker", "db", "redis"] as const;

export const LOG_SERVICE_LABEL: Record<string, string> = {
  web: "Web",
  worker: "Worker",
  db: "Postgres",
  redis: "Redis",
};

const RANGE_MS: Record<LogRange, number> = {
  "1h": 60 * 60 * 1000,
  "6h": 6 * 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
};

export function rangeMs(range: string): number {
  return RANGE_MS[range as LogRange] ?? RANGE_MS["1h"];
}

/** Reads a repeatable/comma-separated filter parameter into a list. */
function listParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string[] {
  const raw = params[key];
  const values = Array.isArray(raw) ? raw : raw ? [raw] : [];

  return values
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
}

export function normalizeQuery(
  params: Record<string, string | string[] | undefined>,
): LogQuery {
  const one = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const range = one("range") ?? "1h";
  const text = one("q") ?? "";
  const limitRaw = Number(one("limit") ?? 200);

  // `all` was the old single-select value; ignore it so old links keep working.
  const services = listParam(params, "service").filter((value) =>
    (LOG_SERVICES as readonly string[]).includes(value),
  );
  const levels = listParam(params, "level").filter((value) =>
    (LOG_LEVELS as readonly string[]).includes(value),
  );

  return {
    services,
    levels,
    range: (LOG_RANGES as readonly string[]).includes(range) ? range : "1h",
    text: text.slice(0, 200),
    limit: Number.isFinite(limitRaw)
      ? Math.min(500, Math.max(1, Math.floor(limitRaw)))
      : 200,
  };
}
