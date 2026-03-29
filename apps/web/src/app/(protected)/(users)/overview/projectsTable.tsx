import { headers } from "next/headers";
import { redirect } from 'next/navigation';
import { DataTable } from "@/components/ui/DataTable";
import { jobColumns } from "./projectTableColumns";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: { page?: string; pageSize?: string };
}) {

  const [{ getAuth }, { getRecentJobsForUser }, { getCurrentUserCore }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/activity/recent"),
    import("@insertscout/core/users/getCurrent")
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  };

  const user = await getCurrentUserCore(session!.user.id);
  if (!user) throw new Error("Unauthorized");

  const page = Number(searchParams.page ?? 1);
  const pageSize = Number(searchParams.pageSize ?? 25);

  const offset = (page - 1) * pageSize;

  const { rows, totalCount } = await getRecentJobsForUser(user.id, {
    jobLimit: pageSize,
    offset,
  });

  return (
    <div className="h-full p-8 space-y-8">
      <section className="page-top-banner flex items-start justify-between">
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Job Activity
          </p>

          <h1 className="text-4xl font-semibold tracking-tight text-white">
            Recent Jobs
          </h1>

          <p className="text-neutral-300 max-w-2xl text-lg">
            Track pipeline executions across your projects.
          </p>
        </div>

        <div className="text-right space-y-3">
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Total Jobs
          </p>

          <p className="text-3xl font-semibold text-white">
            {totalCount}
          </p>
        </div>
      </section>

      <DataTable
        title="Recent Executions"
        columns={jobColumns}
        data={rows}
      />
    </div>
  );
}
