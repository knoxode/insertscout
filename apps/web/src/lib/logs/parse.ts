import type { LogEntry } from "./types";

const OMIT_FIELDS = [
  "time",
  "level",
  "service",
  "msg",
  "message",
  "pid",
  "hostname",
];

const LEVEL_NAMES: Record<number, string> = {
  10: "trace",
  20: "debug",
  30: "info",
  40: "warn",
  50: "error",
  60: "fatal",
};

/**
 * Parses one pino JSON line (or plain text) into a normalised log entry.
 */
export function parseJsonLine(  line: string,
  fallback: { time: string; service?: string },
): LogEntry {
  let parsed: Record<string, unknown> = {};

  try {
    const candidate = JSON.parse(line) as unknown;
    if (candidate && typeof candidate === "object") {
      parsed = candidate as Record<string, unknown>;
    }
  } catch {
    // Plain-text line; keep it as the message.
  }

  const time =
    typeof parsed.time === "string" ? parsed.time : fallback.time;

  const level =
    typeof parsed.level === "number"
      ? (LEVEL_NAMES[parsed.level] ?? "unknown")
      : typeof parsed.level === "string"
        ? parsed.level
        : "unknown";

  const service = normalizeService(
    (typeof parsed.service === "string" ? parsed.service : undefined) ??
      fallback.service,
  );

  const message =
    stringValue(parsed.msg) ??
    stringValue(parsed.message) ??
    stringValue(parsed.err) ??
    (Object.keys(parsed).length === 0 ? line : "");

  return {
    id: `${fallback.time}-${hash(line)}`,
    time,
    level,
    service,
    message,
    fields: omitKeys(parsed, OMIT_FIELDS),
  };
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/**
 * Loki stream labels look like `insertscout_web`; the UI filter uses `web`.
 */
function normalizeService(value?: string): string {
  if (!value) return "unknown";

  const match = /^(.*)_(web|worker|db|redis)$/.exec(value);
  return match?.[2] ?? value;
}

const POSTGRES_LINE =
  /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}\.\d{3}) [^ ]+ \[\d+\] ([A-Z]+):\s*(.*)$/;

const REDIS_LINE =
  /^\d+:[A-Z] (\d{2}) ([A-Z][a-z]{2}) (\d{4}) (\d{2}:\d{2}:\d{2}\.\d{3}) ([.\-*#]) (.*)$/;

const MONTHS: Record<string, string> = {
  Jan: "01",
  Feb: "02",
  Mar: "03",
  Apr: "04",
  May: "05",
  Jun: "06",
  Jul: "07",
  Aug: "08",
  Sep: "09",
  Oct: "10",
  Nov: "11",
  Dec: "12",
};

/** Parses a native Postgres server log line. */
export function parsePostgresLine(
  line: string,
  fallbackTime: string,
): LogEntry {
  const match = POSTGRES_LINE.exec(line);

  if (!match) {
    return plainEntry(line, "db", "info", fallbackTime);
  }

  const [, date, time, pgLevel, message] = match;

  return {
    id: `${fallbackTime}-${hash(line)}`,
    time: `${date}T${time}Z`,
    level: mapPostgresLevel(pgLevel),
    service: "db",
    message: message ?? "",
    fields: {},
  };
}

/** Parses a native Redis server log line. */
export function parseRedisLine(line: string, fallbackTime: string): LogEntry {
  const match = REDIS_LINE.exec(line);

  if (!match) {
    return plainEntry(line, "redis", "info", fallbackTime);
  }

  const [, day, month, year, time, levelChar, message] = match;
  const monthNumber = MONTHS[month ?? ""] ?? "01";

  return {
    id: `${fallbackTime}-${hash(line)}`,
    time: `${year}-${monthNumber}-${day}T${time}Z`,
    level: mapRedisLevel(levelChar),
    service: "redis",
    message: message ?? "",
    fields: {},
  };
}

function plainEntry(
  line: string,
  service: string,
  level: string,
  time: string,
): LogEntry {
  return {
    id: `${time}-${hash(line)}`,
    time,
    level,
    service,
    message: line,
    fields: {},
  };
}

function mapPostgresLevel(level?: string): string {
  switch (level) {
    case "FATAL":
    case "PANIC":
    case "ERROR":
      return "error";
    case "WARNING":
      return "warn";
    case "DEBUG1":
    case "DEBUG2":
    case "DEBUG3":
    case "DEBUG4":
    case "DEBUG5":
      return "debug";
    default:
      return "info";
  }
}

function mapRedisLevel(level?: string): string {
  switch (level) {
    case "#":
      return "warn";
    case "-":
    case ".":
      return "debug";
    default:
      return "info";
  }
}

function omitKeys(
  input: Record<string, unknown>,
  keys: string[],
): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!keys.includes(key)) output[key] = value;
  }
  return output;
}

function hash(value: string): string {
  let result = 0;
  for (let i = 0; i < value.length; i += 1) {
    result = (result * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(result).toString(36);
}
