import {
  getAdminJobRuns,
  getAdminOverview,
} from "@insertscout/db/queries/admin";
import { getSystemHealth } from "@/lib/admin/health";
import { AdminRunsTable } from "@/ui/admin/admin-runs-table";
import { HealthCards } from "@/ui/admin/health-cards";
import { StatCards } from "@/ui/admin/stat-cards";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [overview, health, recentRuns] = await Promise.all([
    getAdminOverview(),
    getSystemHealth(),
    getAdminJobRuns({ page: 1, pageSize: 10 }),
  ]);

  return (
    <div className="space-y-8 p-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-neutral-500">
          Admin
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">
          System overview
        </h1>
        <p className="max-w-3xl text-neutral-400">
          Dependency health, platform counts, and recent runs across all users.
        </p>
      </header>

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
