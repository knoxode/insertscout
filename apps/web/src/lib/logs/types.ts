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
  /** `1h`, `6h`, `24h` or `7d`. Ignored when `from` is set. */
  range: string;
  /** Epoch ms. Set by a custom range or a "context around this line" link. */
  from?: number;
  to?: number;
  limit: number;
  /** Collapse consecutive identical lines (default on). */
  group: boolean;
  /** Wrap long messages (default on). */
  wrap: boolean;
  /** Message text size. */
  font: LogFontSize;
};

export const LOG_FONT_SIZES = ["sm", "md", "lg"] as const;
export type LogFontSize = (typeof LOG_FONT_SIZES)[number];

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

/** Resolves the query's time window in epoch ms. */
export function timeWindow(query: LogQuery): { start: number; end: number } {
  const now = Date.now();
  const end = query.to ?? now;
  const start = query.from ?? end - rangeMs(query.range);

  return { start, end };
}

/** Serialises a query into the `/admin/logs` search params. */
export function queryToSearchParams(query: LogQuery): URLSearchParams {
  const params = new URLSearchParams();

  for (const service of query.services) params.append("service", service);
  for (const level of query.levels) params.append("level", level);
  if (query.range !== "1h") params.set("range", query.range);
  if (query.from != null) params.set("from", String(query.from));
  if (query.to != null) params.set("to", String(query.to));
  if (query.text) params.set("q", query.text);
  if (query.limit !== 200) params.set("limit", String(query.limit));
  if (!query.group) params.set("group", "0");
  if (!query.wrap) params.set("wrap", "0");
  if (query.font !== "md") params.set("font", query.font);

  return params;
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
  const from = toEpoch(one("from"));
  const to = toEpoch(one("to"));
  const text = one("q") ?? "";
  const limitRaw = Number(one("limit") ?? 200);

  // `all` was the old single-select value; ignore it so old links keep working.
  const services = listParam(params, "service").filter((value) =>
    (LOG_SERVICES as readonly string[]).includes(value),
  );
  const levels = listParam(params, "level").filter((value) =>
    (LOG_LEVELS as readonly string[]).includes(value),
  );

  // A custom window must be sane and bounded; otherwise fall back to the
  // preset range.
  const windowValid =
    from != null && to != null && from < to && to - from <= 31 * 24 * 60 * 60 * 1000;

  const font = one("font");

  return {
    services,
    levels,
    range: (LOG_RANGES as readonly string[]).includes(range) ? range : "1h",
    ...(windowValid ? { from, to } : {}),
    text: text.slice(0, 200),
    limit: Number.isFinite(limitRaw)
      ? Math.min(500, Math.max(1, Math.floor(limitRaw)))
      : 200,
    group: one("group") !== "0",
    wrap: one("wrap") !== "0",
    font: (LOG_FONT_SIZES as readonly string[]).includes(font ?? "")
      ? (font as LogFontSize)
      : "md",
  };
}

function toEpoch(value?: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}
