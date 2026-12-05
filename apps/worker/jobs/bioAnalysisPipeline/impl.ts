import {
  markJobRunCompleted,
  startJobRun,
  loadJobExecutionContext,
  markJobRunFailed,
  insertArtifactsForRunDB,
} from "@insertscout/db/operations/jobs";
import createWorkspace from "./utils/generateTmpWorkdir";
import { runInsertionPipeline } from "./postAlignAnalysis/runInsertionPipeline";
import { publishJobResults } from "./publishJobResults";
import { storageProvider } from "@insertscout/storage";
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
  const threads = Number(process.env.PIPELINE_THREADS ?? 2);
  let workspace: string | null = null;

  const jobRun = await startJobRun({ jobId, workerId });

  if (!jobRun) {
    return;
  }

  try {
    const context = await loadJobExecutionContext(jobId);

    workspace = await createWorkspace(jobRun.id);

    const pipelineMode: InsertionDetectionMode = context.hasTdna
      ? "plasmid_assembly"
      : "border_sequence";

    const genomeAbsolute = storageProvider.getLocalPath(
      context.genomeAssembly.fastaPath,
    );

    const readsAbsolute = storageProvider.getLocalPath(context.fastqPath);

    let tdnaAbsolute: string | undefined;

    if (context.tdnaAssembly?.fastaPath) {
      tdnaAbsolute = storageProvider.getLocalPath(
        context.tdnaAssembly.fastaPath,
      );
    }

    const results = await runInsertionPipeline({
      genomeAssemblyDB: context.genomeAssembly,

      ...(context.tdnaAssembly && {
        tdnaAssemblyDB: context.tdnaAssembly,
      }),
      genomeFastaPath: genomeAbsolute,
      plasmidAssemblyPath: tdnaAbsolute ?? null,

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

    await insertArtifactsForRunDB({
      jobRunId: jobRun.id,
      artifactList: artifacts,
    });

    console.info("[runJob] artifacts persisted", {
      jobRunId: jobRun.id,
      count: artifacts.length,
    });

    const completionData = await markJobRunCompleted({
      jobId,
      jobRunId: jobRun.id,
    });

    if (completionData.status === "ANALYSIS_COMPLETE") {
      try {
        const response = await fetch(
          "http://web:3000/api/email/project-completed",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.WORKER_WEBHOOK_TOKEN}`,
            },
            body: JSON.stringify({
              projectId: completionData.projectId,
              userId: completionData.userId,
              message: "Your analysis is complete",
            }),
          },
        );

        if (!response.ok) {
          const text = await response.text();
          console.warn("[runJob] email webhook failed", {
            status: response.status,
            body: text,
          });
        }
      } catch (emailError) {
        // Email is a notification, not part of the analysis result.
        console.warn("[runJob] email webhook unavailable", emailError);
      }
    }
  } catch (err) {
    const isFinalAttempt = bullJob.attemptsMade >= (bullJob.opts.attempts ?? 1);
    await markJobRunFailed({
      jobId,
      jobRunId: jobRun.id,
      errorMessage:
        err instanceof Error ? (err.stack ?? err.message) : String(err),
      isFinalAttempt,
    });

    throw err; // allow BullMQ retry logic
  } finally {
    if (workspace) {
      try {
        await fs.rm(workspace, { recursive: true, force: true });
      } catch (cleanupErr) {
        console.error(`Workspace cleanup failed for ${workspace}`, cleanupErr);
      }
    }
  }
}
