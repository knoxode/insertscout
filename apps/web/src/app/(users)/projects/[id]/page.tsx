export const dynamic = "force-dynamic";
import { connection } from "next/server";

import { headers } from "next/headers";
import { redirect } from 'next/navigation';
import ProjectHeader from "@/ui/user/projects/individual-project/header";
import DraftProjectScreen from "@/ui/user/projects/individual-project/DraftProjectScreen/DraftProjectScreen";
import RunningProjectScreen from "@/ui/user/projects/individual-project/RunningProjectScreen/RunningProjectScreen";
import CompletedProjectScreen from "@/ui/user/projects/individual-project/CompletedProjectScreen/CompletedProjectScreen";
import FailedProjectScreen from "@/ui/user/projects/individual-project/FailedProjectScreen/FailedProjectScreen";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProjectPage({ params }: Props) {
  await connection();

  const { id: projectId } = await params;
  console.log("ProjectPage projectId:", projectId);

  const [{ getAuth }, { getCurrentUserCore }, { getDraftProjectAggregate }, { getCompletedProjectAggregate }, { getProjectStatus }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/users/getCurrent"),

    import("@insertscout/core/project/getDraftProjectAggregate"),
    import("@insertscout/core/project/getCompletedProjectAggregate"),
    import("@insertscout/core/project/getCurrentProject")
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

  const projectMeta = await getProjectStatus(projectId, user.id);
  console.log("projectMeta.status:", projectMeta.status);
  console.log("typeof:", typeof projectMeta.status);

  let data: any;

  switch (projectMeta.status) {
    case "DRAFT":
      data = await getDraftProjectAggregate(projectId, user.id);
      if (data.samples.length === 0) {
        console.log("[Projects Page]: getDraftProjectAggregate in Core didn't provide any samples.")
        console.dir(data, { depth: null });
      }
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
