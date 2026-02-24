import { getUserProjects } from "@/server/queries/projects";
import { getRecentJobsForUser } from "@/server/queries/recentActivity";
import { getOverviewSummary } from "@/server/queries/overview";
import SummaryCardRow from "@/ui/user/projects/overview-page/summary-row";
import ProjectsTable from "@/ui/user/projects/overview-page/project-table";
import RecentJobsTable from "@/ui/user/projects/overview-page/recent-activity";
import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  const summary = await getOverviewSummary(user.id)
  const projects = await getUserProjects(user.id, { limit: 50 });
  const jobs = await getRecentJobsForUser(user.id);


  return (
    <section className="flex flex-col overflow-y-auto gap-4 text-white">
      <div className="page-top-banner text-6xl">
        Welcome {user.name}
      </div>

      <SummaryCardRow data={summary} />
      <ProjectsTable data={projects} />
      <RecentJobsTable data={jobs} />
    </section>
  )
}
