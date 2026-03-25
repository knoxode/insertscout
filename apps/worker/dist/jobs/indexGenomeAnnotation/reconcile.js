import { findAnnotationsNeedingIndexing } from "@insertscout/db/queries/domain";
import { jobQueue } from "@insertscout/queue";
export async function reconcileAnnotationIndexing() {
    const pending = await findAnnotationsNeedingIndexing();
    console.info(`[reconcile] ${pending.length} annotations need indexing`);
    for (const annotation of pending) {
        await jobQueue.add("index-genome-annotation", { annotationId: annotation.id }, {
            jobId: `index-annotation-${annotation.id}`,
            attempts: 3,
            backoff: { type: "exponential", delay: 30_000 },
            removeOnComplete: 1000,
            removeOnFail: 1000,
        });
    }
}
