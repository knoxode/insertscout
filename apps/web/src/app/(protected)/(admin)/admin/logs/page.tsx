import { requireAdmin } from "@/lib/admin/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Alert } from "@/components/ui/panel";
import { normalizeQuery, queryLogs } from "@/lib/logs";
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
    <div className="flex flex-col gap-5 p-6 lg:p-8 md:min-h-0 md:flex-1">
      <PageHeader
        className="shrink-0"
        eyebrow="Admin"
        title="Logs"
        description="Aggregated web, worker, Postgres and Redis logs. Filters update automatically; click a level or service to narrow the view."
        metaLabel="Source"
        metaValue={SOURCE_LABEL[result.source] ?? result.source}
      />

      <div className="shrink-0">
        <LogFilters query={query} />
      </div>

      {result.notice ? (
        <Alert
          variant="warning"
          className="shrink-0 border-amber-800 bg-amber-950/30 px-4 py-3 text-amber-200"
        >
          {result.notice}
        </Alert>
      ) : null}

      <LogTable entries={result.entries} query={query} />
    </div>
  );
}
