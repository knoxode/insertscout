import { requireAdmin } from "@/lib/admin/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Alert } from "@/components/ui/panel";
import {
  normalizeQuery,
  queryLogs,
} from "@/lib/logs";
import { LogAutoRefresh } from "@/ui/admin/log-auto-refresh";
import { LogFilters } from "@/ui/admin/log-filters";
import { LogTable } from "@/ui/admin/log-table";

export const dynamic = "force-dynamic";

const SOURCE_LABEL: Record<string, string> = {
  loki: "Loki",
  file: "Local files",
  none: "Not configured",
};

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
        description="Aggregated web, worker, Postgres and Redis logs. Filters update automatically; open a row's fields for structured context such as jobId or requestId."
        metaLabel="Source"
        metaValue={SOURCE_LABEL[result.source] ?? result.source}
      />

      <LogFilters query={query} />

      {result.notice ? (
        <Alert
          variant="warning"
          className="border-amber-800 bg-amber-950/30 px-4 py-3 text-amber-200"
        >
          {result.notice}
        </Alert>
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
