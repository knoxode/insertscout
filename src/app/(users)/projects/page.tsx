import { getUserProjects } from "@/src/server-actions/queries/projects";
import { getRecentJobsForUser } from "@/src/server-actions/queries/recentActivity";
import { getOverviewSummary } from "@/src/server-actions/queries/overview";
import SummaryCardRow from "@/src/ui/user/projects/overview-page/summary-row";
import ProjectsTable from "@/src/ui/user/projects/overview-page/project-table";
import RecentJobsTable from "@/src/ui/user/projects/overview-page/recent-activity";
import { getCurrentUser } from "@/src/server-actions/auth/getCurrentUser";

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  const summary = await getOverviewSummary(user.id)
  const projects = await getUserProjects(user.id, { limit: 50 });
  const jobs = await getRecentJobsForUser(user.id);


  return (
    <section className="flex flex-col overflow-y-auto gap-4 text-white">
      <div className="border-b border-neutral-600 p-4 text-6xl">
        Welcome {user.name}
      </div>
      <h1 className="text-white text-4xl font-bold"> Summary</h1>

      <SummaryCardRow data={summary} />
      <ProjectsTable data={projects} />
      <RecentJobsTable data={jobs} />
    </section>
  )
}
