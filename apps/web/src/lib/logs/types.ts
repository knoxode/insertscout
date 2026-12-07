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
  /** `all`, `web` or `worker`. */
  service: string;
  /** `all` or a pino level. */
  level: string;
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

export const LOG_LEVELS = [
  "all",
  "debug",
  "info",
  "warn",
  "error",
] as const;

export const LOG_SERVICES = ["all", "web", "worker", "db", "redis"] as const;

export const LOG_SERVICE_LABEL: Record<string, string> = {
  all: "All services",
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

export function normalizeQuery(
  params: Record<string, string | string[] | undefined>,
): LogQuery {
  const one = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const service = one("service") ?? "all";
  const level = one("level") ?? "all";
  const range = one("range") ?? "1h";
  const text = one("q") ?? "";
  const limitRaw = Number(one("limit") ?? 200);

  return {
    service: LOG_SERVICES.includes(service as never) ? service : "all",
    level: LOG_LEVELS.includes(level as never) ? level : "all",
    range: LOG_RANGES.includes(range as never) ? range : "1h",
    text: text.slice(0, 200),
    limit: Number.isFinite(limitRaw)
      ? Math.min(500, Math.max(1, Math.floor(limitRaw)))
      : 200,
  };
}
