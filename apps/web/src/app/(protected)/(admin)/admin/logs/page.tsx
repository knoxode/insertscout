import { requireAdmin } from "@/lib/admin/auth";
import { PageHeader } from "@/components/ui/page-header";
import {
  LOG_LEVELS,
  LOG_RANGES,
  LOG_SERVICE_LABEL,
  LOG_SERVICES,
  normalizeQuery,
  queryLogs,
} from "@/lib/logs";
import { LogAutoRefresh } from "@/ui/admin/log-auto-refresh";
import { LogTable } from "@/ui/admin/log-table";

export const dynamic = "force-dynamic";

const SOURCE_LABEL: Record<string, string> = {
  loki: "Loki",
  file: "Local files",
  none: "Not configured",
};

const fieldClass =
  "rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 outline-none focus:border-neutral-500";

export default async function AdminLogsPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();

  const params = await props.searchParams;
  const query = normalizeQuery(params);
  const result = await queryLogs(query);

  return (
    <div className="space-y-6 p-8">
      <PageHeader
        eyebrow="Admin"
        title="Logs"
        description="Aggregated web and worker logs. Filter by service, level, time range or free text; open a row's fields for structured context such as jobId or requestId."
        metaLabel="Source"
        metaValue={SOURCE_LABEL[result.source] ?? result.source}
      />

      <form
        action="/admin/logs"
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-neutral-800 bg-neutral-900/40 p-4"
      >
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          Service
          <select
            name="service"
            defaultValue={query.service}
            className={fieldClass}
          >
            {LOG_SERVICES.map((service) => (
              <option key={service} value={service}>
                {LOG_SERVICE_LABEL[service] ?? service}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          Level
          <select
            name="level"
            defaultValue={query.level}
            className={fieldClass}
          >
            {LOG_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level === "all" ? "All levels" : level}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          Range
          <select
            name="range"
            defaultValue={query.range}
            className={fieldClass}
          >
            {LOG_RANGES.map((range) => (
              <option key={range} value={range}>
                Last {range}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-[16rem] flex-1 flex-col gap-1 text-xs text-neutral-400">
          Search
          <input
            type="search"
            name="q"
            defaultValue={query.text}
            placeholder="jobId, requestId, message…"
            className={fieldClass}
          />
        </label>

        <button
          type="submit"
          className="rounded-md bg-chart-3 px-4 py-2 text-sm font-medium text-black hover:opacity-90"
        >
          Apply
        </button>

        <a
          href="/admin/logs"
          className="rounded-md border border-neutral-700 px-4 py-2 text-sm text-neutral-300 hover:border-neutral-500 hover:text-white"
        >
          Reset
        </a>
      </form>

      {result.notice ? (
        <div className="rounded-lg border border-amber-800 bg-amber-950/30 px-4 py-3 text-sm text-amber-200">
          {result.notice}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-neutral-500">
          {result.entries.length} entries in the last {query.range}
        </p>
        <LogAutoRefresh />
      </div>

      <LogTable entries={result.entries} />
    </div>
  );
}
