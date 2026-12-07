import SummaryCardRow from "@/ui/user/projects/overview-page/summary-row";
import ProjectsTableClient from "@/ui/user/projects/overview-page/project-table";
import RecentJobsTable from "@/ui/user/projects/overview-page/recent-activity";
import { redirect } from "next/navigation";
import PageBanner from "./page-banner";
import { firstName as firstNameOf } from "@insertscout/core/format/person";

export default async function ProjectsPage(props: {
  user: string;
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
  }>;
}) {
  const [
    { getAuthedUser },
    { getUserProjects },
    { getRecentJobsForUser },
    { getOverviewSummary },
  ] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
    import("@insertscout/core/project/getUserProjects"),
    import("@insertscout/core/activity/recent"),
    import("@insertscout/core/overview/overview"),
  ]);

  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  if (!user.onboardingCompleted) {
    redirect("/onboarding");
  }

  const summary = await getOverviewSummary(user.id);
  const { rows: jobs } = await getRecentJobsForUser(user.id);

  const params = await props.searchParams;

  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.max(1, Number(params.pageSize) || 5);
  const search = params.search ?? "";
  const { rows: projects } = await getUserProjects(user.id, {
    page,
    pageSize,
    search,
    includeDeleted: false,
  });
  const firstName = firstNameOf(user.name);

  const hasRecentActivity = jobs.length > 0;

  return (
    <section className="flex flex-col gap-4 font-sans text-white">
      <PageBanner firstName={firstName} />

      <SummaryCardRow data={summary} />
      <ProjectsTableClient projects={projects} />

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
