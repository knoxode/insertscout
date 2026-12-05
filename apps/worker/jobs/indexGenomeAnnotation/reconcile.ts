import { findAnnotationsNeedingIndexing } from "@insertscout/db/queries/domain";
import { jobQueue } from "@insertscout/queue";
import { logger } from "../../worker/logger";

export async function reconcileAnnotationIndexing() {
  const pending = await findAnnotationsNeedingIndexing();

  logger.info({ pending: pending.length }, "Annotations needing indexing");

  for (const annotation of pending) {
    const jobId = `index-annotation-${annotation.id}`;
    const existing = await jobQueue.getJob(jobId);

    if (existing) {
      const state = await existing.getState();

      if (state === "failed") {
        logger.info({ jobId }, "Retrying failed index job");
        await existing.retry("failed", { resetAttemptsMade: true });
        continue;
      }

      if (state === "completed" || state === "unknown") {
        // A finished job with the same stable id would otherwise block the
        // re-add below. Remove it so a newly-pending annotation can run again.
        logger.info({ jobId }, "Replacing finished index job");
        await existing.remove();
      } else {
        // waiting / delayed / active: already queued or running.
        continue;
      }
    }

    await jobQueue.add(
      "index-genome-annotation",
      { annotationId: annotation.id },
      {
        jobId,
        attempts: 3,
        backoff: { type: "exponential", delay: 30_000 },
        removeOnComplete: 1000,
        removeOnFail: 1000,
      }
    );
  }
}
