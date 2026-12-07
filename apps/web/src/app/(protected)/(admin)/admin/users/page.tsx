import { getAdminUsers } from "@insertscout/db/queries/admin";
import { AdminUsersTable } from "@/ui/admin/admin-users-table";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { rows, totalCount } = await getAdminUsers({
    page: 1,
    pageSize: 200,
  });

  return (
    <div className="space-y-8 p-8">
      <PageHeader
        eyebrow="Admin"
        title="Users"
        description="All registered accounts and their platform activity."
      />

      <AdminUsersTable users={rows} totalCount={totalCount} />
    </div>
  );
}
