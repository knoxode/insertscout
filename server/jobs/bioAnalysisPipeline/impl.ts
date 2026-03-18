import { startJobRun, loadJobExecutionContext, markJobRunCompleted, markJobRunFailed, insertArtifactsForRun } from "./dbTransitions";
import createWorkspace from "./generateTmpWorkdir";
import { runInsertionPipeline } from "./postAlignAnalysis/runInsertionPipeline";
import { publishJobResults } from "./publishJobResults";
import storageProvider from "@/lib/storage";
import fs from "fs/promises";

import type { InsertionDetectionMode } from "./postAlignAnalysis/types";
import type { Job as BullJob } from "bullmq";

export async function runLegacyPipeline({
  workerId,
  jobId,
  bullJob,
}: {
  workerId: string;
  jobId: string;
  bullJob: BullJob;
}) {
  const threads = 8;
  let workspace: string | null = null;

  // 1️⃣ Attempt to transition job → RUNNING
  const jobRun = await startJobRun({ jobId, workerId });

  if (!jobRun) {
    return; // not in PENDING
  }

  try {
    const context = await loadJobExecutionContext(jobId);

    workspace = await createWorkspace(jobRun.id);

    const pipelineMode: InsertionDetectionMode =
      context.hasTdna ? "plasmid_assembly" : "border_sequence";


    const genomeAbsolute =
      await storageProvider.materializeToLocalPath(
        context.genomeAssembly.fastaPath
      );

    const readsAbsolute =
      await storageProvider.materializeToLocalPath(
        context.fastqPath
      );

    let tdnaAbsolute: string | undefined;

    if (context.tdnaAssembly?.fastaPath) {
      tdnaAbsolute = await storageProvider.materializeToLocalPath(
        context.tdnaAssembly.fastaPath
      );
    }

    const results = await runInsertionPipeline({

      genomeAssemblyDB: context.genomeAssembly,

      tdnaAssemblyDB: context.tdnaAssembly,
      genomeFastaPath: genomeAbsolute,
      plasmidAssemblyPath: tdnaAbsolute,

      readsFastqPath: readsAbsolute,
      workspacePath: workspace,
      threads,
      mode: pipelineMode,
    });

    const artifacts = await publishJobResults({
      storageProvider,
      jobId,
      jobRunId: jobRun.id,
      workspacePath: workspace,
      results,
      projectId: context.projectId,
    });

    await insertArtifactsForRun({ jobRunId: jobRun.id, artifactList: artifacts });

    console.info("[runJob] artifacts persisted", {
      jobRunId: jobRun.id,
      count: artifacts.length,
    });

    await markJobRunCompleted({
      jobId,
      jobRunId: jobRun.id,
    });

  } catch (err) {
    const isFinalAttempt = bullJob.attemptsMade >= (bullJob.opts.attempts ?? 1);
    await markJobRunFailed({
      jobId,
      jobRunId: jobRun.id,
      errorMessage:
        err instanceof Error ? err.stack ?? err.message : String(err),
      isFinalAttempt
    });

    throw err; // allow BullMQ retry logic
  } finally {
    if (workspace) {
      try {
        await fs.rm(workspace, { recursive: true, force: true });
      } catch (cleanupErr) {
        console.error(
          `Workspace cleanup failed for ${workspace}`,
          cleanupErr
        );
      }
    }
  }
}
