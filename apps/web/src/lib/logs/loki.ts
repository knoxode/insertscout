import {
  rangeMs,
  type LogQuery,
  type LogResult,
} from "./types";
import { parseJsonLine } from "./parse";

type LokiStream = {
  stream?: Record<string, string>;
  values?: Array<[string, string]>;
};

type LokiResponse = {
  data?: {
    result?: LokiStream[];
  };
};

/**
 * Queries the homelab Loki instance. The web container joins the observability
 * overlay in production, so no authentication is needed (Loki runs with
 * `auth_enabled: false`).
 */
export async function queryLoki(query: LogQuery): Promise<LogResult> {
  const baseUrl = process.env.LOKI_URL;
  if (!baseUrl) {
    return {
      entries: [],
      source: "none",
      notice: "LOKI_URL is not configured.",
    };
  }

  const stack = process.env.LOKI_STACK ?? "insertscout";
  const logql = buildLogQL(query, stack);
  const end = BigInt(Date.now()) * 1_000_000n;
  const start = end - BigInt(rangeMs(query.range)) * 1_000_000n;

  const url = new URL("/loki/api/v1/query_range", baseUrl);
  url.searchParams.set("query", logql);
  url.searchParams.set("start", start.toString());
  url.searchParams.set("end", end.toString());
  url.searchParams.set("limit", String(query.limit));
  url.searchParams.set("direction", "backward");

  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return {
      entries: [],
      source: "loki",
      notice: "Loki is not reachable from the web container.",
    };
  }

  if (!response.ok) {
    return {
      entries: [],
      source: "loki",
      notice: `Loki returned HTTP ${response.status}.`,
    };
  }

  let payload: LokiResponse;
  try {
    payload = (await response.json()) as LokiResponse;
  } catch {
    return {
      entries: [],
      source: "loki",
      notice: "Loki returned an unreadable response.",
    };
  }

  const entries = (payload.data?.result ?? [])
    .flatMap((stream) =>
      (stream.values ?? []).map(([timestamp, line]) =>
        parseJsonLine(line, {
          time: timestampToIso(timestamp),
          ...(stream.stream?.service
            ? { service: stream.stream.service }
            : {}),
        }),
      ),
    )
    .sort((a, b) => b.time.localeCompare(a.time))
    .slice(0, query.limit);

  return { entries, source: "loki" };
}

export function buildLogQL(query: LogQuery, stack = "insertscout"): string {
  const selector = buildSelector(stack, query.service);
  const filters: string[] = ["| json"];

  if (query.level !== "all") {
    filters.push(`| level="${escapeLogQL(query.level)}"`);
  }

  if (query.text.trim()) {
    filters.push(`|= "${escapeLogQL(query.text.trim())}"`);
  }

  return `${selector} ${filters.join(" ")}`;
}

function buildSelector(stack: string, service: string): string {
  const base = `stack="${escapeLogQL(stack)}"`;

  if (service === "all") {
    return `{${base}}`;
  }

  return `{${base}, service="${escapeLogQL(`${stack}_${service}`)}"}`;
}

function timestampToIso(timestamp: string): string {
  try {
    const ms = Number(BigInt(timestamp) / 1_000_000n);
    return new Date(ms).toISOString();
  } catch {
    const parsed = new Date(timestamp);
    return Number.isNaN(parsed.getTime())
      ? new Date().toISOString()
      : parsed.toISOString();
  }
}

function escapeLogQL(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, " ");
}
