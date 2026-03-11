import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";
import { getDraftProjectAggregate } from "server/queries/getDraftProjectAggregate";
import ProjectHeader from "@/ui/user/projects/individual-project/header";
import DraftProjectScreen from "@/ui/user/projects/individual-project/DraftProjectScreen/DraftProjectScreen";
import RunningProjectScreen from "@/ui/user/projects/individual-project/RunningProjectScreen/RunningProjectScreen";

type Props = {
  params: { id: string };
};

export default async function ProjectPage({ params }: Props) {
  const { id: projectId } = await params;

  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const data = await getDraftProjectAggregate(projectId, user.id);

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

      {data.project.status === "ANALYSIS_COMPLETE" && (
        <CompletedProjectScreen data={data} user={user} />
      )}

      {data.project.status === "ANALYSIS_FAILED" && (
        <FailedProjectScreen data={data} user={user} />
      )}
    </div>
  );

}
