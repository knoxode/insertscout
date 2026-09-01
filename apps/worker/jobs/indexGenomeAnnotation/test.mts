import { findAnnotationsNeedingIndexing } from "@insertscout/db/queries/domain";
import { jobQueue } from "@insertscout/queue";

console.log("Running annotation indexing reconciliation...");

console.log("DATABASE_URL:", process.env.DATABASE_URL);

console.log("Querying database...");

const pending = await findAnnotationsNeedingIndexing();

console.log("Database query returned");

console.info(`[reconcile] ${pending.length} annotations need indexing`);

for (const annotation of pending) {
  const job = await jobQueue.add(
    "index-genome-annotation",
    { annotationId: annotation.id },
    {
      jobId: `index-annotation-${annotation.id}`,
      attempts: 3,
      backoff: { type: "exponential", delay: 30_000 },
      removeOnComplete: 1000,
      removeOnFail: 1000,
    },
  );

  console.info(
    `[reconcile] queued annotation=${annotation.id} jobId=${job.id}`,
  );
}

await jobQueue.close();

console.log("Reconciliation complete.");
