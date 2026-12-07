import {
  rangeMs,
  type LogEntry,
  type LogQuery,
  type LogResult,
} from "./types";
import { open, stat } from "node:fs/promises";
import { resolveLogFile } from "@insertscout/logger";
import { parseJsonLine } from "./parse";

const MAX_TAIL_BYTES = 2 * 1024 * 1024;

/**
 * Reads the opt-in JSONL sink written by `@insertscout/logger` when
 * `LOG_FILE` is set. Both dev processes append to the same file, so the admin
 * page sees web and worker logs without Loki.
 */
export async function queryLocalFile(query: LogQuery): Promise<LogResult> {
  const rawFile = process.env.LOG_FILE?.trim();
  const file = rawFile ? resolveLogFile(rawFile) : undefined;

  if (!file) {
    return {
      entries: [],
      source: "none",
      notice:
        "Log aggregation is not configured. Set LOKI_URL in production, or LOG_FILE for local development.",
    };
  }

  const info = await stat(file).catch(() => null);

  if (!info) {
    return {
      entries: [],
      source: "file",
      notice: `Log file ${file} does not exist yet. Start the app with LOG_FILE set.`,
    };
  }

  if (!info.isFile()) {
    return {
      entries: [],
      source: "file",
      notice: `${file} is not a regular file.`,
    };
  }

  const start = Math.max(0, info.size - MAX_TAIL_BYTES);
  const length = info.size - start;

  if (length === 0) {
    return { entries: [], source: "file" };
  }

  const handle = await open(file, "r");
  const buffer = Buffer.alloc(length);

  try {
    await handle.read(buffer, 0, length, start);
  } finally {
    await handle.close();
  }

  let text = buffer.toString("utf8");
  if (start > 0) {
    // The tail may begin mid-line; drop the partial first line.
    const newline = text.indexOf("\n");
    text = newline === -1 ? "" : text.slice(newline + 1);
  }

  const cutoff = Date.now() - rangeMs(query.range);
  const needle = query.text.trim().toLowerCase();
  const entries: LogEntry[] = [];

  for (const line of text.split("\n")) {
    if (!line.trim()) continue;

    const entry = parseJsonLine(line, { time: new Date().toISOString() });
    const timestamp = Date.parse(entry.time);

    if (Number.isFinite(timestamp) && timestamp < cutoff) continue;
    if (query.level !== "all" && entry.level !== query.level) continue;
    if (query.service !== "all" && entry.service !== query.service) continue;
    if (needle && !line.toLowerCase().includes(needle)) continue;

    entries.push(entry);
  }

  entries.sort((a, b) => b.time.localeCompare(a.time));

  return { entries: entries.slice(0, query.limit), source: "file" };
}
