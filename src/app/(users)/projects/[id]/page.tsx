import { getCurrentUser } from "@/src/server-actions/auth/getCurrentUser";
import currentProjectInfo from "@/src/server-actions/queries/currentProject";
import ProjectHeader from "@/src/ui/user/projects/individual-project/header";
import DraftProjectView from "@/src/ui/user/projects/individual-project/DraftProjectView";
import SampleUploadSection from "@/src/ui/user/projects/individual-project/components/sampleUploadSection";
import RunningProjectView from "@/src/ui/user/projects/individual-project/RunningProjectView";
import CompletedProjectView from "@/src/ui/user/projects/individual-project/CompletedProjectView";
import FailedProjectView from "@/src/ui/user/projects/individual-project/FailedProjectView";
import ReferenceSelectionCard from "@/src/ui/user/projects/individual-project/components/refGenomeSelection";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProjectPage({ params }: Props) {
  const { id: projectId } = await params;
  const user = await getCurrentUser();
  const project = await currentProjectInfo(projectId);

  let content: React.ReactNode;

  switch (project.status) {
    case "DRAFT":
      content = (
        <>
          <DraftProjectView project={project} user={user} />
          <SampleUploadSection project={project} />
          <ReferenceSelectionCard project={project} />
        </>
      );
      break;

    case "ANALYSIS_RUNNING":
      content = (
        <RunningProjectView project={project} user={user} />
      );
      break;

    case "ANALYSIS_COMPLETE":
      content = (
        <CompletedProjectView project={project} user={user} />
      );
      break;

    case "ANALYSIS_FAILED":
      content = (
        <FailedProjectView project={project} user={user} />
      );
      break;

    default:
      content = null;
  }

  return (
    <>
      <div className="space-y-8">
        <ProjectHeader project={project} />
        {content}
      </div>
      {project.status === "DRAFT" && (
        <div
          className="
          fixed bottom-0 left-64 right-0
          border-t border-neutral-800
          bg-neutral-900/95 backdrop-blur-md
          px-6 py-4
          flex justify-end
        "
        >
          <button
            className="
            px-6 py-2 rounded-md
            bg-indigo-600 hover:bg-indigo-500
            text-white text-sm font-medium
          "
          >
            Start Analysis
          </button>
        </div>
      )}
    </>
  );
}
