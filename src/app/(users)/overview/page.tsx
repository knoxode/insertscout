import { getRecentJobsForUser } from "server/queries/recentActivity";
import { getOverviewSummary } from "server/queries/overview";
import SummaryCardRow from "@/ui/user/projects/overview-page/summary-row";
import ProjectsTable from "@/ui/user/projects/overview-page/project-table";
import RecentJobsTable from "@/ui/user/projects/overview-page/recent-activity";
import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";
import { getUserProjects } from "server/queries/projects";

export default async function ProjectsPage(
  props: {
    searchParams: Promise<{
      page?: string
      pageSize?: string
      search?: string
    }>
  }
) {
  const user = await getCurrentUser();
  const summary = await getOverviewSummary(user.id)
  const { rows: jobs } = await getRecentJobsForUser(user.id);

  const params = await props.searchParams;

  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.max(1, Number(params.pageSize) || 5);
  const search = params.search ?? "";
  const { rows: projects, totalCount } = await getUserProjects(user.id, { page, pageSize, search });


  return (
    <section className="flex flex-col gap-4 text-white">
      <div className="page-top-banner text-6xl">
        Welcome {user.name}
      </div>

      <SummaryCardRow data={summary} />
      <ProjectsTable projects={projects} page={page} pageSize={pageSize} totalCount={totalCount} />
      <RecentJobsTable data={jobs} />
    </section>
  )
}
