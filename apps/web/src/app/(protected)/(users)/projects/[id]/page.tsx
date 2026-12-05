export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import ProjectHeader from "@/ui/user/projects/individual-project/header";
import DraftProjectScreen from "@/ui/user/projects/individual-project/DraftProjectScreen/DraftProjectScreen";
import RunningProjectScreen from "@/ui/user/projects/individual-project/RunningProjectScreen/RunningProjectScreen";
import CompletedProjectScreen from "@/ui/user/projects/individual-project/CompletedProjectScreen/CompletedProjectScreen";
import FailedProjectScreen from "@/ui/user/projects/individual-project/FailedProjectScreen/FailedProjectScreen";
import type { DraftProjectDTO } from "@insertscout/core/project/getDraftProjectAggregate";
import type { CompletedProjectDTO } from "@insertscout/core/project/getCompletedProjectAggregate";

type Props = {
  params: Promise<{ id: string }>;
};

type ProjectPageData =
  | { kind: "draft"; data: DraftProjectDTO }
  | { kind: "completed"; data: CompletedProjectDTO };

export default async function ProjectPage({ params }: Props) {
  const [
    { getAuthedUser },
    { getDraftProjectAggregate },
    { getCompletedProjectAggregate },
    { getProjectStatus },
  ] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),

    import("@insertscout/core/project/getDraftProjectAggregate"),
    import("@insertscout/core/project/getCompletedProjectAggregate"),
    import("@insertscout/core/project/getCurrentProject"),
  ]);

  const { id: projectId } = await params;

  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  const projectMeta = await getProjectStatus(projectId, user.id);

  let pageData: ProjectPageData;

  switch (projectMeta.status) {
    case "DRAFT":
    case "ANALYSIS_RUNNING":
      pageData = {
        kind: "draft",
        data: await getDraftProjectAggregate(projectId, user.id),
      };
      break;

    case "ANALYSIS_COMPLETE":
    case "ANALYSIS_FAILED":
      pageData = {
        kind: "completed",
        data: await getCompletedProjectAggregate(projectId, user.id),
      };
      break;

    default:
      throw new Error(`Unhandled project status: ${projectMeta.status}`);
  }

  return (
    <div className="space-y-8 font-sans">
      <ProjectHeader project={pageData.data.project} />
      {pageData.kind === "draft" &&
        pageData.data.project.status === "DRAFT" && (
          <DraftProjectScreen data={pageData.data} user={user} />
        )}

      {pageData.kind === "draft" &&
        pageData.data.project.status === "ANALYSIS_RUNNING" && (
          <RunningProjectScreen data={pageData.data} user={user} />
        )}

      {pageData.kind === "completed" &&
        projectMeta.status === "ANALYSIS_COMPLETE" && (
          <CompletedProjectScreen data={pageData.data} user={user} />
        )}

      {pageData.kind === "completed" &&
        pageData.data.project.status === "ANALYSIS_FAILED" && (
          <FailedProjectScreen data={pageData.data} user={user} />
        )}
    </div>
  );
}
