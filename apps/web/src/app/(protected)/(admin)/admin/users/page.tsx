import { getAdminUsers } from "@insertscout/db/queries/admin";
import { AdminUsersTable } from "@/ui/admin/admin-users-table";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { rows, totalCount } = await getAdminUsers({
    page: 1,
    pageSize: 200,
  });

  return (
    <div className="space-y-8 p-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-neutral-500">
          Admin
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">Users</h1>
        <p className="max-w-3xl text-neutral-400">
          All registered accounts and their platform activity.
        </p>
      </header>

      <AdminUsersTable users={rows} totalCount={totalCount} />
    </div>
  );
}
