import { jobQueue } from "@insertscout/queue";

export async function registerIndexGenomeAnnotationSchedulers() {
  await jobQueue.upsertJobScheduler(
    "reconcile-genome-annotation-indexing",
    { every: 10 * 60 * 1000 },
    {
      name: "reconcile-genome-annotation-indexing",
      data: {},
      opts: {
        attempts: 3,
        backoff: { type: "exponential", delay: 30_000 },
        removeOnComplete: 1000,
        removeOnFail: 1000,
      },
    }
  );
}
