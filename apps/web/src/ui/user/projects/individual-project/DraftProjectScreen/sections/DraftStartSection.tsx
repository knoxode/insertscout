import { startAnalysis } from "@insertscout/core/project/transitions";
import type { ProjectReadinessResult } from "@insertscout/core/project/readiness";
import { revalidatePath } from "next/cache";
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
    <section className="card space-y-6">
      <h2 className="card-header">Start Analysis</h2>
      <p className="text-base">
        Press the button below to add your samples to our processing queue.
      </p>

      {readiness.blockingReasons.length > 0 && (
        <div className="border w-fit border-red-600/30 bg-red-950/40 rounded-lg p-4">
          <p className="text-sm font-medium text-red-400 mb-2">
            Project cannot run
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm text-red-300">
            {readiness.blockingReasons.map((reason, i) => (
              <li key={i}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {readiness.warnings.length > 0 && (
        <div className="border w-fit border-amber-600/30 bg-amber-950/40 rounded-lg p-4">
          <p className="text-sm font-medium text-amber-400 mb-2">Warnings</p>
          <ul className="list-disc pl-5 space-y-1 text-sm text-amber-300">
            {readiness.warnings.map((warning, i) => (
              <li key={i}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {readiness.isReady && (
        <div className="border w-fit border-green-600/30 bg-green-950/40 rounded-lg p-4">
          <p className="text-sm text-green-400">Project is ready for analysis.</p>
        </div>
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
            card-header
            transition-colors
          "
        >
          Start Analysis
        </button>
      </form>
    </section>
  );
}
