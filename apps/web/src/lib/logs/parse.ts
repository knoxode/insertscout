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
export function parseJsonLine(
  line: string,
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

  const match = /^(.*)_(web|worker)$/.exec(value);
  return match?.[2] ?? value;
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
