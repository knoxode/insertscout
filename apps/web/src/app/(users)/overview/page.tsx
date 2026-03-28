import SummaryCardRow from "@/ui/user/projects/overview-page/summary-row";
import ProjectsTable from "@/ui/user/projects/overview-page/project-table";
import RecentJobsTable from "@/ui/user/projects/overview-page/recent-activity";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function ProjectsPage(props: {
  user: string;
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
  }>;
}) {
  const [
    { getAuth },
    { getCurrentUserCore },
    { getUserProjects },
    { getRecentJobsForUser },
    { getOverviewSummary },
  ] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/users/getCurrent"),
    import("@insertscout/core/project/getUserProjects"),
    import("@insertscout/core/activity/recent"),
    import("@insertscout/core/overview/overview"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  }

  const user = await getCurrentUserCore(session!.user.id);
  if (!user) throw new Error("Unauthorized");

  const summary = await getOverviewSummary(user.id);
  const { rows: jobs } = await getRecentJobsForUser(user.id);

  const params = await props.searchParams;

  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.max(1, Number(params.pageSize) || 5);
  const search = params.search ?? "";
  const { rows: projects, totalCount } = await getUserProjects(user.id, {
    page,
    pageSize,
    search,
    includeDeleted: false,
  });
  const firstName = user.name.split(" ")[0];

  const hasRecentActivity = jobs.length > 0;

  return (
    <section className="flex flex-col gap-4 text-white">
      <div className="page-top-banner text-6xl">Welcome {firstName}!</div>

      <SummaryCardRow data={summary} />
      <ProjectsTable
        projects={projects}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
      />

      {hasRecentActivity ? (
        <RecentJobsTable data={jobs} />
      ) : (
        <div className="bg-neutral-900/70 border border-neutral-700 rounded-xl p-6 text-center">
          <p className="text-sm text-neutral-300">
            No recent job activity yet.
          </p>
          <p className="text-sm text-neutral-400 mt-1">
            Once analysis begins, your jobs (queued, running, and completed)
            will appear here.
          </p>
        </div>
      )}
    </section>
  );
}
