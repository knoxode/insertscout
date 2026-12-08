import { Fragment } from "react";
import Link from "next/link";
import {
  ChevronRightIcon,
  CodeBracketIcon,
} from "@heroicons/react/24/outline";

import { Panel, eyebrowClass } from "@/components/ui/panel";
import {
  queryToSearchParams,
  timeWindow,
  type LogEntry,
  type LogQuery,
} from "@/lib/logs";
import {
  logLevelAccent,
  logLevelClass,
  logLevelColor,
} from "@/lib/presentation/status";
import { formatDateTime, formatShortDate, formatTime } from "@/lib/timeHelpers/time-helpers";
import { cn } from "@/lib/utils";
import { LogAutoRefresh } from "@/ui/admin/log-auto-refresh";
import { CopyButton } from "@/ui/admin/log-copy-button";

const chipBase =
  "inline-flex items-center rounded-md border border-neutral-700/80 bg-neutral-900/60 px-2 py-0.5 text-xs font-medium uppercase tracking-wider text-neutral-300 transition-colors";

const FONT_CLASS: Record<LogQuery["font"], string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
};

/** Adds or removes a value from a filter list. */
export function toggleFilterValue(values: string[], value: string): string[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

/**
 * Builds a filter URL from the current query, keeping the unrelated filters
 * intact so a click only changes that one dimension.
 */
export function filterHref(
  query: LogQuery,
  patch: Partial<
    Pick<LogQuery, "services" | "levels" | "from" | "to" | "group" | "wrap" | "font">
  >,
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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Highlights the search term inside a message. */
function highlight(message: string, needle: string) {
  const term = needle.trim();
  if (!term) return message;

  const pattern = new RegExp(`(${escapeRegExp(term)})`, "gi");
  return message.split(pattern).map((part, index) =>
    part.toLowerCase() === term.toLowerCase() ? (
      <mark
        key={index}
        className="rounded bg-amber-300/25 px-0.5 text-amber-100"
      >
        {part}
      </mark>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

const HISTOGRAM_BINS = 56;

/** Stacked-by-level density bars for the selected window. */
function LogHistogram({
  entries,
  query,
}: {
  entries: LogEntry[];
  query: LogQuery;
}) {
  const { start, end } = timeWindow(query);
  const span = Math.max(1, end - start);
  const binWidth = span / HISTOGRAM_BINS;

  const bins = Array.from({ length: HISTOGRAM_BINS }, () => new Map<string, number>());

  for (const entry of entries) {
    const time = Date.parse(entry.time);
    if (!Number.isFinite(time)) continue;

    const index = Math.min(
      HISTOGRAM_BINS - 1,
      Math.max(0, Math.floor((time - start) / binWidth)),
    );
    const counts = bins[index] ?? new Map<string, number>();
    counts.set(entry.level, (counts.get(entry.level) ?? 0) + 1);
  }

  const totals = bins.map((counts) =>
    [...counts.values()].reduce((sum, count) => sum + count, 0),
  );
  const max = Math.max(1, ...totals);

  return (
    <div className="border-b border-neutral-800/80 px-4 py-2">
      <div className="flex h-12 items-end gap-px">
        {bins.map((counts, index) => {
          const from = Math.round(start + index * binWidth);
          const to = Math.round(from + binWidth);
          const total = totals[index] ?? 0;
          const levels = [...counts.entries()];

          return (
            <Link
              key={index}
              href={filterHref(query, { from, to })}
              title={
                total === 0
                  ? `${formatDateTime(from)} · no entries`
                  : `${formatDateTime(from)} · ${levels
                      .map(([level, count]) => `${level} ${count}`)
                      .join(", ")}`
              }
              className="group/bin relative flex h-full flex-1 flex-col justify-end rounded-sm hover:bg-white/5"
            >
              {levels.map(([level, count]) => (
                <span
                  key={level}
                  style={{
                    height: `${Math.max(4, (count / max) * 100)}%`,
                    backgroundColor: logLevelColor(level),
                  }}
                  className="w-full opacity-70 group-hover/bin:opacity-100"
                />
              ))}
              {total === 0 ? (
                <span className="h-px w-full bg-neutral-800" />
              ) : null}
            </Link>
          );
        })}
      </div>

      <div className="mt-1 flex justify-between text-[10px] uppercase tracking-wider text-neutral-600">
        <span>{formatTime(start)}</span>
        <span>{formatTime(end)}</span>
      </div>
    </div>
  );
}

const LEVEL_ORDER = ["fatal", "error", "warn", "info", "debug", "trace", "raw"];

export function LogTable({
  entries,
  query,
}: {
  entries: LogEntry[];
  query: LogQuery;
}) {
  const rows = query.group
    ? groupEntries(entries)
    : entries.map((entry) => ({
        entry,
        count: 1,
        newest: entry.time,
        oldest: entry.time,
      }));

  const counts = new Map<string, number>();

  for (const entry of entries) {
    counts.set(entry.level, (counts.get(entry.level) ?? 0) + 1);
  }

  const countedLevels = [...counts.entries()].sort(
    ([a], [b]) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b),
  );

  const exportParams = queryToSearchParams(query);
  const messageText = FONT_CLASS[query.font];

  return (
    <Panel className="flex min-h-0 flex-1 flex-col overflow-hidden bg-neutral-950/90!">
      <LogHistogram entries={entries} query={query} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800/80 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-neutral-500">
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
            {rows.length !== entries.length
              ? ` · ${rows.length} rows`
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

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <ViewToggle
            label="Group"
            active={query.group}
            href={filterHref(query, { group: !query.group })}
          />
          <ViewToggle
            label="Wrap"
            active={query.wrap}
            href={filterHref(query, { wrap: !query.wrap })}
          />
          <div className="flex items-center overflow-hidden rounded-md border border-neutral-700/80">
            {(["sm", "md", "lg"] as const).map((size) => (
              <Link
                key={size}
                href={filterHref(query, { font: size })}
                title={`${size === "sm" ? "Small" : size === "md" ? "Default" : "Large"} text`}
                className={cn(
                  "px-2 py-0.5 font-medium text-neutral-400 hover:bg-neutral-800 hover:text-white",
                  query.font === size && "bg-neutral-800 text-white",
                )}
              >
                {size === "sm" ? "A-" : size === "md" ? "A" : "A+"}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-1 text-neutral-500">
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
                <th className="w-14 px-2 py-2 text-center">
                  <span className="sr-only">Repeated count</span>
                </th>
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
                    <td className="px-2 py-2.5 text-center">
                      {count > 1 ? (
                        <span
                          title={`${count} identical lines between ${formatDateTime(oldest)} and ${formatDateTime(newest)}`}
                          className="inline-flex min-w-8 items-center justify-center rounded-full border border-amber-600/70 bg-amber-950/50 px-1.5 py-0.5 text-xs font-semibold text-amber-200"
                        >
                          ×{count}
                        </span>
                      ) : null}
                    </td>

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
                          levels: toggleFilterValue(query.levels, entry.level),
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

                    <td
                      className={cn(
                        "px-3 py-2.5 text-neutral-100",
                        !query.wrap && "max-w-0",
                      )}
                    >
                      <div className="flex w-full items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              messageText,
                              "leading-relaxed",
                              query.wrap
                                ? "whitespace-pre-wrap break-words"
                                : "truncate",
                            )}
                            title={query.wrap ? undefined : entry.message}
                          >
                            {entry.message ? (
                              highlight(entry.message, query.text)
                            ) : (
                              <span className="text-neutral-500">—</span>
                            )}
                          </p>

                          {Object.keys(entry.fields).length > 0 ? (
                            <details className="group/fields mt-2">
                              <summary className="inline-flex cursor-pointer select-none items-center gap-2 rounded-full border border-sky-800/70 bg-sky-950/40 px-3.5 py-1.5 text-sm font-medium text-sky-200 shadow-sm transition-colors hover:border-sky-500/80 hover:bg-sky-900/50 hover:text-white">
                                <ChevronRightIcon className="h-4 w-4 transition-transform group-open/fields:rotate-90" />
                                <CodeBracketIcon className="h-4 w-4 opacity-80" />
                                Fields
                                <span className="text-sky-300/70">
                                  ({Object.keys(entry.fields).length})
                                </span>
                              </summary>

                              <div className="mt-2 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950/80">
                                <div className="flex items-center justify-between border-b border-neutral-800 px-3 py-1.5">
                                  <span className="text-[11px] uppercase tracking-widest text-neutral-500">
                                    Structured fields
                                  </span>
                                  <CopyButton
                                    className="opacity-100"
                                    value={JSON.stringify(entry.fields, null, 2)}
                                    label="Copy fields as JSON"
                                  />
                                </div>

                                <dl className="grid grid-cols-[minmax(5rem,auto)_1fr] gap-x-5 gap-y-1.5 px-3 py-3 font-mono text-[13px] leading-relaxed">
                                  {Object.entries(entry.fields).map(([key, value]) => (
                                    <Fragment key={key}>
                                      <dt className="text-sky-300/80">{key}</dt>
                                      <dd className="break-words text-neutral-200">
                                        {typeof value === "string"
                                          ? value
                                          : JSON.stringify(value)}
                                      </dd>
                                    </Fragment>
                                  ))}
                                </dl>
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

/** Small toolbar toggle rendered as a link so it stays server-rendered. */
function ViewToggle({
  label,
  active,
  href,
}: {
  label: string;
  active: boolean;
  href: string;
}) {
  return (
    <Link
      href={href}
      title={`${active ? "Disable" : "Enable"} ${label.toLowerCase()} (currently ${active ? "on" : "off"})`}
      className={cn(
        "rounded-md border px-2 py-0.5 font-medium transition-colors",
        active
          ? "border-neutral-500 bg-neutral-800 text-white"
          : "border-neutral-700/80 text-neutral-400 hover:border-neutral-500 hover:text-white",
      )}
    >
      {label}
    </Link>
  );
}
