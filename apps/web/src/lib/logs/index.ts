import { queryLoki } from "./loki";
import { queryLocalFile } from "./local";
import type { LogQuery, LogResult } from "./types";

export {
  LOG_LEVELS,
  LOG_RANGES,
  LOG_SERVICE_LABEL,
  LOG_SERVICES,
  normalizeQuery,
  queryToSearchParams,
  timeWindow,
} from "./types";

export type { LogEntry, LogQuery, LogResult, LogSource } from "./types";

/**
 * Resolves the active log source once:
 * - production: Loki (Docker logs already aggregated by Alloy)
 * - local dev: the `LOG_FILE` JSONL sink
 */
export async function queryLogs(query: LogQuery): Promise<LogResult> {
  if (process.env.LOKI_URL) {
    return queryLoki(query);
  }

  return queryLocalFile(query);
}
