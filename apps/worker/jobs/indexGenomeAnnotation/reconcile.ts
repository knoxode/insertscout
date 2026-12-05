import { findAnnotationsNeedingIndexing } from "@insertscout/db/queries/domain";
import { jobQueue } from "@insertscout/queue";

export async function reconcileAnnotationIndexing() {
  const pending = await findAnnotationsNeedingIndexing();

  console.info(`[reconcile] ${pending.length} annotations need indexing`);

  for (const annotation of pending) {
    const jobId = `index-annotation-${annotation.id}`;
    const existing = await jobQueue.getJob(jobId);

    if (existing) {
      const state = await existing.getState();

      if (state === "failed") {
        console.info(`[reconcile] retrying failed index job ${jobId}`);
        await existing.retry("failed", { resetAttemptsMade: true });
        continue;
      }

      if (state === "completed" || state === "unknown") {
        // A finished job with the same stable id would otherwise block the
        // re-add below. Remove it so a newly-pending annotation can run again.
        console.info(`[reconcile] replacing finished index job ${jobId}`);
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
