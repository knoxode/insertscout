import { claimNextJobRun, loadJobExecutionContext, markJobRunCompleted, markJobRunFailed } from "./bioAnalysisPipeline/dbTransitions";
import createWorkspace from "./bioAnalysisPipeline/generateTmpWorkdir";
import { runInsertionPipeline } from "./bioAnalysisPipeline/postAlignAnalysis/runInsertionPipeline";
import type { InsertionDetectionMode } from "./bioAnalysisPipeline/postAlignAnalysis/types";
import { publishJobResults } from "./bioAnalysisPipeline/publishJobResults";
import storageProvider from "@/lib/storage";
import fs from "fs/promises";

export default async function runJob({ workerId }: { workerId: string }) {
  const threads = 8;

  const claim = await claimNextJobRun(workerId);
  if (!claim) return;

  const { jobId, jobRun } = claim;

  let workspace: string | null = null;

  try {
    const context = await loadJobExecutionContext(jobId);

    workspace = await createWorkspace(jobRun.id);

    const pipelineMode: InsertionDetectionMode = context.hasTdna ? "plasmid_assembly" : "border_sequence";

    const results = await runInsertionPipeline({
      genomeFastaPath: context.genomeFastaPath,
      plasmidAssemblyPath: context.tdnaFastaPath,
      readsFastqPath: context.fastqPath,
      workspacePath: workspace,
      threads: threads,
      mode: pipelineMode,

    })

    await publishJobResults({
      storageProvider,
      jobId,
      workspacePath: workspace,
      results
    });

    await markJobRunCompleted({
      jobId,
      jobRunId: jobRun.id,
    });
  } catch (err) {
    await markJobRunFailed({
      jobId: jobId,
      jobRunId: jobRun.id,
      errorMessage: err instanceof Error ? err.message : String(err),
    });
    throw err;
  } finally {
    if (workspace) {
      try {
        await fs.rm(workspace, { recursive: true, force: true });
      } catch (cleanupErr) {
        console.error(`Workspace cleanup failed for ${workspace}`, cleanupErr)
      };
    };
  }
}
