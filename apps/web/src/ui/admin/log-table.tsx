import Link from "next/link";

import { Panel, eyebrowClass } from "@/components/ui/panel";
import type { LogEntry, LogQuery } from "@/lib/logs";
import { logLevelClass } from "@/lib/presentation/status";
import { formatDateTime, formatShortDate, formatTime } from "@/lib/timeHelpers/time-helpers";
import { cn } from "@/lib/utils";
import { LogAutoRefresh } from "@/ui/admin/log-auto-refresh";

const chipBase =
  "inline-flex items-center rounded-md border border-neutral-700/80 bg-neutral-900/60 px-2 py-0.5 text-xs font-medium uppercase tracking-wider text-neutral-300 transition-colors";

/** Adds or removes a value from a filter list. */
export function toggleFilterValue(values: string[], value: string): string[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

/**
 * Builds a filter URL from the current query, keeping the unrelated filters
 * intact so clicking a chip only changes that one dimension.
 */
export function filterHref(
  query: LogQuery,
  patch: Partial<Pick<LogQuery, "services" | "levels">>,
): string {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();

  for (const service of next.services) params.append("service", service);
  for (const level of next.levels) params.append("level", level);
  if (next.range !== "1h") params.set("range", next.range);
  if (next.text) params.set("q", next.text);
  if (next.limit !== 200) params.set("limit", String(next.limit));

  const search = params.toString();
  return search ? `/admin/logs?${search}` : "/admin/logs";
}

export function LogTable({
  entries,
  query,
}: {
  entries: LogEntry[];
  query: LogQuery;
}) {
  return (
    <Panel className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-800/80 px-4 py-2">
        <p className="text-xs text-neutral-500">
          {entries.length} {entries.length === 1 ? "entry" : "entries"} · last{" "}
          {query.range}
        </p>
        <LogAutoRefresh />
      </div>

      {entries.length === 0 ? (
        <p className="px-6 py-12 text-center text-sm text-neutral-400">
          No log entries matched these filters.
        </p>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead
              className={cn(
                eyebrowClass,
                "sticky top-0 z-10 border-b border-neutral-800/80 bg-neutral-950/95 backdrop-blur",
              )}
            >
              <tr>
                <th className="w-[7rem] px-3 py-2">Time</th>
                <th className="w-[5.5rem] px-3 py-2">Level</th>
                <th className="w-[6rem] px-3 py-2">Service</th>
                <th className="px-3 py-2">Message</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const levelActive = query.levels.includes(entry.level);
                const serviceActive = query.services.includes(entry.service);

                return (
                  <tr
                    key={entry.id}
                    className="border-t border-neutral-800/60 align-top hover:bg-neutral-900/40"
                  >
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-neutral-400">
                      <time
                        dateTime={entry.time}
                        title={formatDateTime(entry.time)}
                        className="block text-neutral-300"
                      >
                        {formatTime(entry.time)}
                      </time>
                      <span className="text-[11px] text-neutral-500">
                        {formatShortDate(entry.time)}
                      </span>
                    </td>

                    <td className="px-3 py-2">
                      <Link
                        href={filterHref(query, {
                          levels: toggleFilterValue(
                            query.levels,
                            entry.level,
                          ),
                        })}
                        title={
                          levelActive
                            ? `Remove ${entry.level} from the filter`
                            : `Add ${entry.level} to the filter`
                        }
                        className={cn(
                          logLevelClass(entry.level),
                          "hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                          levelActive && "ring-1 ring-white/60",
                        )}
                      >
                        <span className="size-1.5 rounded-full bg-current" />
                        {entry.level}
                      </Link>
                    </td>

                    <td className="px-3 py-2">
                      <Link
                        href={filterHref(query, {
                          services: toggleFilterValue(
                            query.services,
                            entry.service,
                          ),
                        })}
                        title={
                          serviceActive
                            ? `Remove ${entry.service} from the filter`
                            : `Add ${entry.service} to the filter`
                        }
                        className={cn(
                          chipBase,
                          "hover:border-neutral-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                          serviceActive && "border-neutral-400 bg-neutral-800 text-white",
                        )}
                      >
                        {entry.service}
                      </Link>
                    </td>

                    <td className="px-3 py-2 text-neutral-200">
                      <p className="whitespace-pre-wrap text-base leading-relaxed break-words">
                        {entry.message || (
                          <span className="text-neutral-500">—</span>
                        )}
                      </p>
                      {Object.keys(entry.fields).length > 0 ? (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-xs text-neutral-500 hover:text-neutral-300">
                            fields
                          </summary>
                          <pre className="mt-2 overflow-x-auto rounded bg-black/40 p-2 text-xs text-neutral-400">
                            {JSON.stringify(entry.fields, null, 2)}
                          </pre>
                        </details>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
