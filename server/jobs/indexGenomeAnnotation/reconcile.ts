import { db } from "@/lib/db";
import { genomeAnnotations } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { pipelineQueue } from "server/queue/pipelineQueue";

export async function reconcileAnnotationIndexing() {
  const pending = await db.query.genomeAnnotations.findMany({
    where: or(
      eq(genomeAnnotations.indexStatus, "PENDING"),
      eq(genomeAnnotations.indexStatus, "FAILED")
    ),
  });

  console.info(`[reconcile] ${pending.length} annotations need indexing`);

  for (const annotation of pending) {
    await pipelineQueue.add(
      "index-genome-annotation",
      { annotationId: annotation.id },
      {
        jobId: `index-annotation-${annotation.id}`,
        attempts: 3,
        backoff: { type: "exponential", delay: 30_000 },
        removeOnComplete: 1000,
        removeOnFail: 1000,
      }
    );
  }
}
