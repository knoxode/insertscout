import { runAlignment } from "./bioAnalysisPipeline/Alignment";
import { claimNextJobRun, loadJobExecutionContext, markJobRunCompleted, markJobRunFailed } from "./bioAnalysisPipeline/dbTransitions";
import filterUnmappedReads from "./bioAnalysisPipeline/filterUnmappedReads";
import createWorkspace from "./bioAnalysisPipeline/generateTmpWorkdir";
import { publishJobResults } from "./bioAnalysisPipeline/publishJobResults";
import AnalysisCoordinator from "./bioAnalysisPipeline/postAlignAnalysis/coordinator";
import storageProvider from "@/lib/storage";

export default async function runJob({ workerId }: { workerId: string }) {
  const threads = 8;

  const claim = await claimNextJobRun(workerId);
  if (!claim) return;

  const { jobId, jobRun } = claim;

  let workspace: string | null = null;

  try {
    const context = await loadJobExecutionContext(jobId);

    workspace = await createWorkspace(jobRun.id);

    const aligned = await runAlignment({
      fastqPath: context.fastqPath,
      referencePath: context.genomeFastaPath,
      outputPath: workspace,
      threads
    });

    const filtered = await filterUnmappedReads({
      inputBam: aligned.bamPath,
      outputPath: workspace,
      threads
    });

    const { } = await AnalysisCoordinator();

    await publishJobResults({
      storageProvider,
      jobId,
      workspacePath: workspace,
      analysis
    });

    await markJobRunCompleted(jobRun.id, {});
  } catch (err) {
    await markJobRunFailed();
    throw err;
  } finally {
    if (workspace) {
      await fs.rm(workspace, { recursive: true, force: true });
    }
  }
}
