import Link from "next/link";
import { ChevronRightIcon } from "@heroicons/react/24/outline";

import { Panel, eyebrowClass } from "@/components/ui/panel";
import {
  queryToSearchParams,
  type LogEntry,
  type LogQuery,
} from "@/lib/logs";
import { logLevelAccent, logLevelClass } from "@/lib/presentation/status";
import { formatDateTime, formatShortDate, formatTime } from "@/lib/timeHelpers/time-helpers";
import { cn } from "@/lib/utils";
import { LogAutoRefresh } from "@/ui/admin/log-auto-refresh";
import { CopyButton } from "@/ui/admin/log-copy-button";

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
  patch: Partial<Pick<LogQuery, "services" | "levels" | "from" | "to">>,
): string {
  const next = { ...query, ...patch };
  const search = queryToSearchParams(next).toString();
  return search ? `/admin/logs?${search}` : "/admin/logs";
}

/** A row after collapsing consecutive identical lines. */
type LogRow = {
  entry: LogEntry;
  count: number;
  newest: string;
  oldest: string;
};

function groupEntries(entries: LogEntry[]): LogRow[] {
  const rows: LogRow[] = [];

  for (const entry of entries) {
    const previous = rows[rows.length - 1];

    if (
      previous &&
      previous.entry.service === entry.service &&
      previous.entry.level === entry.level &&
      previous.entry.message === entry.message
    ) {
      previous.count += 1;
      previous.oldest = entry.time;
      continue;
    }

    rows.push({
      entry,
      count: 1,
      newest: entry.time,
      oldest: entry.time,
    });
  }

  return rows;
}

const LEVEL_ORDER = ["fatal", "error", "warn", "info", "debug", "trace", "raw"];

export function LogTable({
  entries,
  query,
}: {
  entries: LogEntry[];
  query: LogQuery;
}) {
  const rows = groupEntries(entries);
  const counts = new Map<string, number>();

  for (const entry of entries) {
    counts.set(entry.level, (counts.get(entry.level) ?? 0) + 1);
  }

  const countedLevels = [...counts.entries()].sort(
    ([a], [b]) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b),
  );

  const exportParams = queryToSearchParams(query);

  return (
    <Panel className="flex min-h-0 flex-1 flex-col overflow-hidden bg-neutral-950/90!">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800/80 px-4 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs text-neutral-500">
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
            {rows.length !== entries.length
              ? ` · ${rows.length} rows after grouping`
              : ""}
          </p>

          {countedLevels.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {countedLevels.map(([level, count]) => (
                <Link
                  key={level}
                  href={filterHref(query, {
                    levels: toggleFilterValue(query.levels, level),
                  })}
                  title={`Toggle the ${level} filter`}
                  className={cn(
                    logLevelClass(level),
                    "hover:brightness-125",
                    query.levels.includes(level) && "ring-1 ring-white/60",
                  )}
                >
                  <span className="size-1.5 rounded-full bg-current" />
                  {level} {count}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-xs text-neutral-500">
            <span>Export</span>
            {(["json", "csv"] as const).map((format) => {
              const params = new URLSearchParams(exportParams);
              params.set("format", format);
              return (
                <a
                  key={format}
                  href={`/admin/logs/export?${params.toString()}`}
                  className="rounded border border-neutral-700 px-1.5 py-0.5 uppercase tracking-wider hover:border-neutral-500 hover:text-white"
                >
                  {format}
                </a>
              );
            })}
          </div>
          <LogAutoRefresh />
        </div>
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
                "sticky top-0 z-10 border-b border-neutral-700 bg-neutral-900/95 text-neutral-400 backdrop-blur",
              )}
            >
              <tr>
                <th className="w-[7.5rem] px-3 py-2">Time</th>
                <th className="w-[5.5rem] px-3 py-2">Level</th>
                <th className="w-[6rem] px-3 py-2">Service</th>
                <th className="px-3 py-2">Message</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ entry, count, newest, oldest }) => {
                const levelActive = query.levels.includes(entry.level);
                const serviceActive = query.services.includes(entry.service);
                const entryMs = Date.parse(entry.time);

                return (
                  <tr
                    key={`${entry.id}-${count}`}
                    className={cn(
                      "group/row border-t border-neutral-800 align-top border-l-2 even:bg-white/[0.02] hover:bg-neutral-900/70",
                      logLevelAccent(entry.level),
                    )}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-sm text-neutral-400">
                      <time
                        dateTime={entry.time}
                        title={formatDateTime(entry.time)}
                        className="block text-neutral-200"
                      >
                        {formatTime(entry.time)}
                      </time>
                      <span className="flex items-center gap-1 text-xs text-neutral-500">
                        {formatShortDate(entry.time)}
                        {Number.isFinite(entryMs) ? (
                          <Link
                            href={filterHref(query, {
                              from: entryMs - 30_000,
                              to: entryMs + 30_000,
                            })}
                            title="Show 30 seconds around this line"
                            className="underline decoration-dotted underline-offset-2 opacity-0 hover:text-white focus-visible:opacity-100 group-hover/row:opacity-100"
                          >
                            context
                          </Link>
                        ) : null}
                      </span>
                    </td>

                    <td className="px-3 py-2.5">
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

                    <td className="px-3 py-2.5">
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

                    <td className="px-3 py-2.5 text-neutral-100">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="whitespace-pre-wrap text-base leading-relaxed break-words">
                            {count > 1 ? (
                              <span
                                title={`${count} identical lines between ${formatDateTime(oldest)} and ${formatDateTime(newest)}`}
                                className="mr-2 inline-flex items-center rounded-full border border-amber-700/70 bg-amber-950/40 px-2 py-0.5 align-middle text-xs font-semibold text-amber-200"
                              >
                                ×{count}
                              </span>
                            ) : null}
                            {entry.message || (
                              <span className="text-neutral-500">—</span>
                            )}
                          </p>

                          {Object.keys(entry.fields).length > 0 ? (
                            <details className="group/fields mt-1.5">
                              <summary className="inline-flex cursor-pointer select-none items-center gap-1.5 rounded-md border border-neutral-600/80 bg-neutral-900/80 px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-neutral-300 hover:border-neutral-400 hover:text-white">
                                <ChevronRightIcon className="h-3.5 w-3.5 transition-transform group-open/fields:rotate-90" />
                                Fields
                                <span className="text-neutral-500">
                                  ({Object.keys(entry.fields).length})
                                </span>
                              </summary>

                              <div className="mt-2">
                                <div className="mb-1.5 flex justify-end">
                                  <CopyButton
                                    value={JSON.stringify(entry.fields, null, 2)}
                                    label="Copy fields as JSON"
                                  />
                                </div>
                                <pre className="overflow-x-auto rounded-md border border-neutral-800 bg-black/50 p-3 text-[13px] leading-relaxed text-neutral-300">
                                  {JSON.stringify(entry.fields, null, 2)}
                                </pre>
                              </div>
                            </details>
                          ) : null}
                        </div>

                        <CopyButton
                          value={`${entry.time} ${entry.level} ${entry.service} ${entry.message}`}
                          label="Copy this log line"
                          className="mt-0.5 shrink-0"
                        />
                      </div>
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
