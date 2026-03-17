import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";
import { getDraftProjectAggregate } from "server/queries/getDraftProjectAggregate";
import { getCompletedProjectAggregate } from "server/queries/getCompletedProjectAggregate";
import { getProjectStatus } from "server/queries/currentProject";
import ProjectHeader from "@/ui/user/projects/individual-project/header";
import DraftProjectScreen from "@/ui/user/projects/individual-project/DraftProjectScreen/DraftProjectScreen";
import RunningProjectScreen from "@/ui/user/projects/individual-project/RunningProjectScreen/RunningProjectScreen";
import CompletedProjectScreen from "@/ui/user/projects/individual-project/CompletedProjectScreen/CompletedProjectScreen";
import FailedProjectScreen from "@/ui/user/projects/individual-project/FailedProjectScreen/FailedProjectScreen";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProjectPage({ params }: Props) {
  const { id: projectId } = await params;
  console.log("ProjectPage projectId:", projectId);

  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const projectMeta = await getProjectStatus(projectId, user.id);
  console.log("projectMeta.status:", projectMeta.status);
  console.log("typeof:", typeof projectMeta.status);

  let data: any;

  switch (projectMeta.status) {
    case "DRAFT":
      data = await getDraftProjectAggregate(projectId, user.id);
      break;

    case "ANALYSIS_RUNNING":
      data = await getDraftProjectAggregate(projectId, user.id);
      // or getRunningProjectAggregate if you create one
      break;

    case "ANALYSIS_COMPLETE":
      data = await getCompletedProjectAggregate(projectId, user.id);
      console.log("Completed aggregate:", data);
      break;

    case "ANALYSIS_FAILED":
      data = await getCompletedProjectAggregate(projectId, user.id);
      break;

    default:
      throw new Error(`Unhandled project status: ${projectMeta.status}`);
  }
  return (
    <div className="space-y-8">
      <ProjectHeader project={data.project} />
      {/* <ProjectStatusView data={data} user={user} />*/}
      {data.project.status === "DRAFT" && (
        <DraftProjectScreen data={data} user={user} />
      )}

      {data.project.status === "ANALYSIS_RUNNING" && (
        <RunningProjectScreen data={data} user={user} />
      )}

      {projectMeta.status === "ANALYSIS_COMPLETE" && (
        <CompletedProjectScreen data={data} user={user} />
      )}

      {data.project.status === "ANALYSIS_FAILED" && (
        <FailedProjectScreen data={data} user={user} />
      )}
    </div>
  );

}
