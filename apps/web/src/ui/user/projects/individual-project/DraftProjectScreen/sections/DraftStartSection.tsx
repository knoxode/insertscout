import { startAnalysis } from "@insertscout/core/project/transitions";
import type { ProjectReadinessResult } from "@insertscout/core/project/readiness";
import { revalidatePath } from "next/cache";
import { Alert } from "@/components/ui/panel";
type Props = {
  projectId: string;
  readiness: ProjectReadinessResult;
};

async function startAnalysisAction(formData: FormData) {
  "use server";
  const projectId = formData.get("projectId");
  if (typeof projectId !== "string") return;

  await startAnalysis(projectId);

  revalidatePath(`/projects/${projectId}`);
}

export default function DraftStartSection({ projectId, readiness }: Props) {
  return (
    <section className="space-y-6">
      <p className="text-sm text-neutral-400">
        Press the button below to add your samples to our processing queue.
      </p>

      {readiness.blockingReasons.length > 0 && (
        <Alert
          variant="danger"
          title="Project cannot run"
          titleClassName="text-red-400"
          className="w-fit"
        >
          <ul className="list-disc pl-5 space-y-1">
            {readiness.blockingReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </Alert>
      )}

      {readiness.warnings.length > 0 && (
        <Alert
          variant="warning"
          title="Warnings"
          titleClassName="text-amber-400"
          className="w-fit"
        >
          <ul className="list-disc pl-5 space-y-1">
            {readiness.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Alert>
      )}

      {readiness.isReady && (
        <Alert variant="success" className="w-fit text-green-400">
          Project is ready for analysis.
        </Alert>
      )}

      <form action={startAnalysisAction}>
        <input type="hidden" name="projectId" value={projectId} />
        <button
          type="submit"
          disabled={!readiness.isReady}
          className="
            px-4 py-2 rounded-md
            bg-indigo-600 hover:bg-indigo-500
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-colors
          "
        >
          Start Analysis
        </button>
      </form>
    </section>
  );
}
