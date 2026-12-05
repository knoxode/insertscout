import { getAdminJobRuns } from "@insertscout/db/queries/admin";
import { AdminRunsTable } from "@/ui/admin/admin-runs-table";

export const dynamic = "force-dynamic";

export default async function AdminRunsPage() {
  const { rows, totalCount } = await getAdminJobRuns({
    page: 1,
    pageSize: 200,
  });

  return (
    <div className="space-y-8 p-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-neutral-500">
          Admin
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">Job runs</h1>
        <p className="max-w-3xl text-neutral-400">
          Every pipeline run across all users, with worker and artifact details.
        </p>
      </header>

      <AdminRunsTable
        runs={rows}
        title="All runs"
        subtitle={`${totalCount} total run(s)`}
      />
    </div>
  );
}
