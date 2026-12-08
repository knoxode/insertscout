import { open, stat } from "node:fs/promises";
import { resolveLogFile } from "@insertscout/logger";
import { parseLogLine } from "./parse";
import {
  timeWindow,
  type LogEntry,
  type LogQuery,
  type LogResult,
} from "./types";

const MAX_TAIL_BYTES = 2 * 1024 * 1024;

type LocalSource = {
  path: string;
  parse: (line: string, fallbackTime: string) => LogEntry;
};

/**
 * Reads the opt-in app JSONL sink plus the native Postgres/Redis logs created
 * by scripts/dev-services.sh. This is the development counterpart to Loki.
 */
export async function queryLocalFile(query: LogQuery): Promise<LogResult> {
  const sources = localSources();
  const fallbackTime = new Date().toISOString();
  const { start, end } = timeWindow(query);
  const needle = query.text.trim().toLowerCase();

  const entries: LogEntry[] = [];
  let foundAny = false;

  for (const source of sources) {
    const lines = await readTail(source.path);
    if (lines == null) continue;
    foundAny = true;

    for (const line of lines) {
      const entry = source.parse(line, fallbackTime);
      const timestamp = Date.parse(entry.time);

      if (Number.isFinite(timestamp) && (timestamp < start || timestamp > end)) {
        continue;
      }
      if (query.levels.length > 0 && !query.levels.includes(entry.level)) continue;
      if (query.services.length > 0 && !query.services.includes(entry.service)) continue;
      if (needle && !line.toLowerCase().includes(needle)) continue;

      entries.push(entry);
    }
  }

  if (!foundAny) {
    return {
      entries: [],
      source: "none",
      notice:
        "No local log files found. Set LOG_FILE for app logs, or start the native services with ./scripts/dev-services.sh.",
    };
  }

  entries.sort((a, b) => b.time.localeCompare(a.time));

  return { entries: entries.slice(0, query.limit), source: "file" };
}

function localSources(): LocalSource[] {
  const sources: LocalSource[] = [];
  const logFile = process.env.LOG_FILE?.trim();

  if (logFile) {
    sources.push({
      path: resolveLogFile(logFile),
      parse: (line, time) => parseLogLine(line, { time }),
    });
  }

  const stateDir = process.env.DEV_STATE_DIR?.trim() || ".dev";
  const postgresLog =
    process.env.POSTGRES_LOG?.trim() || `${stateDir}/postgres.log`;
  const redisLog = process.env.REDIS_LOG?.trim() || `${stateDir}/redis.log`;

  sources.push({
    path: resolveLogFile(postgresLog),
    parse: (line, time) => parseLogLine(line, { time, service: "db" }),
  });
  sources.push({
    path: resolveLogFile(redisLog),
    parse: (line, time) => parseLogLine(line, { time, service: "redis" }),
  });

  return sources;
}

/**
 * Reads at most MAX_TAIL_BYTES from the end of a file. Returns null when the
 * file does not exist. Drops a partial first line when starting mid-file.
 */
async function readTail(file: string): Promise<string[] | null> {
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return null;

  const start = Math.max(0, info.size - MAX_TAIL_BYTES);
  const length = info.size - start;
  if (length === 0) return [];

  const handle = await open(file, "r");
  const buffer = Buffer.alloc(length);

  try {
    await handle.read(buffer, 0, length, start);
  } finally {
    await handle.close();
  }

  let text = buffer.toString("utf8");
  if (start > 0) {
    const newline = text.indexOf("\n");
    text = newline === -1 ? "" : text.slice(newline + 1);
  }

  return text
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0);
}
