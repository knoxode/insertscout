import { getAdminJobRuns } from "@insertscout/db/queries/admin";
import { AdminRunsTable } from "@/ui/admin/admin-runs-table";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default async function AdminRunsPage() {
  const { rows, totalCount } = await getAdminJobRuns({
    page: 1,
    pageSize: 200,
  });

  return (
    <div className="space-y-8 p-8">
      <PageHeader
        eyebrow="Admin"
        title="Job runs"
        description="Every pipeline run across all users, with worker and artifact details."
      />

      <AdminRunsTable
        runs={rows}
        title="All runs"
        subtitle={`${totalCount} total run(s)`}
      />
    </div>
  );
}
