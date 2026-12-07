import {
  getAdminJobRuns,
  getAdminOverview,
} from "@insertscout/db/queries/admin";
import { getSystemHealth } from "@/lib/admin/health";
import { AdminRunsTable } from "@/ui/admin/admin-runs-table";
import { HealthCards } from "@/ui/admin/health-cards";
import { StatCards } from "@/ui/admin/stat-cards";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [overview, health, recentRuns] = await Promise.all([
    getAdminOverview(),
    getSystemHealth(),
    getAdminJobRuns({ page: 1, pageSize: 10 }),
  ]);

  return (
    <div className="space-y-8 p-8">
      <PageHeader
        eyebrow="Admin"
        title="System overview"
        description="Dependency health, platform counts, and recent runs across all users."
      />

      <HealthCards health={health} />

      <StatCards
        counts={overview.counts}
        jobsByStatus={overview.jobsByStatus}
        runsByStatus={overview.runsByStatus}
      />

      <AdminRunsTable
        runs={recentRuns.rows}
        title="Recent runs"
        subtitle="Latest job runs across all users"
      />
    </div>
  );
}
